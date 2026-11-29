# SPDX-License-Identifier: GPL-3.0-or-later
#
# DeckMania - Stream Deck integration for Blender
# Copyright (C) 2024-2026 Igor Kekeljevic, Nikola Vasiljevski
#
# This program is free software: you can redistribute it and/or modify
# it under the terms of the GNU General Public License as published by
# the Free Software Foundation, either version 3 of the License, or
# (at your option) any later version.
#
# This program is distributed in the hope that it will be useful,
# but WITHOUT ANY WARRANTY; without even the implied warranty of
# MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
# GNU General Public License for more details.
#
# You should have received a copy of the GNU General Public License
# along with this program.  If not, see <https://www.gnu.org/licenses/>.

"""
Module handling communication between the controller and the Stream Deck.
Must run in a separate thread rather than the main thread,
as a blocking while loop would freeze the Blender interface.

Uses a WebSocket client.
"""

import bpy
from bpy.app.handlers import persistent

import json
import threading
import asyncio
import os
import time
import traceback
import logging
logger = logging.getLogger("DeckMania")

# Assuming 'websockets' and 'controller' are local imports
from . import websockets

THREAD = None
SERVER = None
HOST = "127.0.0.1"

CEND = "\33[0m"
CBOLD = "\33[1m"
CRED = "\33[31m"
CSD = "\33[34m"

# Read port from the file
port_path = os.path.join(
    bpy.utils.script_path_user(), "addons", "deckmania_streamdeck_blender", "port"
)
try:
    with open(port_path, "r") as file:
        PORT = file.read().strip()
except FileNotFoundError:
    PORT = "9999"  # Default port if file not found
    logger.warning(f"DM > SD > PORT > Port file not found. Using default port: {PORT}")

# This will hold the queue for messages from Blender to the WebSocket
MESSAGE_QUEUE = None
# A global variable to store the event loop from the worker thread
LOOP = None


def send_to_controller(data):
    """
    When something needs to be sent to the controller.
    """
    from .controller import view_streamdeck_receive
    view_streamdeck_receive(data)


async def send_to_streamdeck_coroutine(msg):
    """
    Sends a message to the Stream Deck, handles connection errors.
    This is an async function that must be called from within the event loop.
    """
    global SERVER
    if SERVER and not SERVER.closed:
        try:
            logger.info(f"===>> DM > SD > SEND TO STREAMDECK > Message: {msg}")
            if "timestamp" in msg:
                ms = int(time.time() * 1000) - msg["timestamp"]
                logger.info(f"===>> Send started after {ms}ms.")
            await SERVER.send(json.dumps(msg))
        except websockets.ConnectionClosed:
            logger.error("DM > SD > SEND TO STREAMDECK > Error: ConnectionClosed")
            conn_error()
        except Exception as e:
            logger.error(
                f"DM > SD > SEND TO STREAMDECK > Unexpected error while sending: {e}"
            )
    else:
        conn_error()


def send_to_streamdeck(msg):
    """
    Non-async function to be called from Blender's main thread.
    It puts the message into the queue for the async loop to handle.
    """
    global LOOP
    # Check if the event loop is available before attempting to schedule a task.
    if LOOP and LOOP.is_running():
        # Use the global LOOP object directly.
        asyncio.run_coroutine_threadsafe(send_to_streamdeck_coroutine(msg), LOOP)
    else:
        conn_error()


def conn_error():
    """Handles connection errors uniformly"""
    payload = {"event": "conn_close"}
    send_to_controller(payload)


async def listener_task(websocket):
    """Listens for messages from the WebSocket and handles them."""
    global SERVER
    try:
        while True:
            data = await websocket.recv()
            # logger.info(f"DM > SD > LISTENER > Received raw data: {data}")
            try:
                # First, parse the JSON into a variable
                parsed_data = json.loads(data)
                # Then, pass the variable to the controller function
                send_to_controller(parsed_data)
            except Exception as e:
                # This block will now handle a broader range of errors.
                logger.error(
                    f"DM > SD > LISTENER > An error occurred after receiving data: {e}"
                )
                logger.error(traceback.format_exc())
                # If the data is empty, it's still a good indicator of a closed connection.
                if not data:
                    raise websockets.ConnectionClosed(
                        1000, "Connection closed with empty data"
                    )

    except websockets.ConnectionClosed as close_error:
        logger.warning(
            f"DM > SD > LISTENER > Connection with StreamDeck closed: {close_error}"
        )
        SERVER = None
        payload = {"event": "conn_close"}
        send_to_controller(payload)


async def connect_to_websocket():
    """
    Opens a connection and manages the listener task.
    """
    global SERVER
    while True:
        try:
            async with websockets.connect(f"ws://localhost:{PORT}") as websocket:
                logger.info(
                    f"DM > SD > CONNECT TO WS > Connected to StreamDeck at ws://localhost:{PORT}"
                )

                SERVER = websocket  # Store the connection

                # Create and run a task to listen for messages
                await listener_task(websocket)

        except (ConnectionRefusedError, OSError) as connection_error:
            logger.error(
                f"DM > SD > CONNECT TO WS > WebSocket connection attempt failed: {connection_error}"
            )
            SERVER = None

        except Exception as general_error:
            logger.error(
                f"DM > SD > CONNECT TO WS > An unexpected error occurred: {general_error}"
            )
            SERVER = None

        # We need to make sure the connection error callback is always triggered
        # on an unexpected disconnection.
        finally:
            if SERVER is None:
                conn_error()

        # Wait some seconds before trying to reconnect
        await asyncio.sleep(5.0)


def thread_function():
    """
    Opens a new thread and sets up the asyncio event loop.
    """
    global LOOP, MESSAGE_QUEUE
    if SERVER is None:
        try:
            loop = asyncio.new_event_loop()
            asyncio.set_event_loop(loop)

            # Store a reference to the loop in a global variable
            LOOP = loop

            # Create a queue for passing messages from the main thread
            MESSAGE_QUEUE = asyncio.Queue()

            # Schedule the connection task and the queue consumer
            loop.create_task(connect_to_websocket())
            loop.run_forever()
            loop.close()
        except Exception as e:
            logger.error(f"DM > SD > THREAD > Start Connection Error: {str(e)}")


def ensure_thread_is_running():
    global THREAD
    if THREAD is None or not THREAD.is_alive():
        logger.info("DM > SD > ENSURE THREAD > Starting new connection thread...")
        THREAD = threading.Thread(target=thread_function, daemon=True)
        THREAD.start()


@persistent
def start_thread(scene):
    """
    Blender handler. Starts the thread if it isn't active.
    """
    ensure_thread_is_running()


def register():
    """Register add-on"""
    bpy.app.handlers.load_post.append(start_thread)
    logger.info("DM > SD > View StreamDeck Register")


def unregister():
    """Unregister add-on"""
    bpy.app.handlers.load_post.remove(start_thread)
    logger.info("DM > SD > View StreamDeck Unregister")
