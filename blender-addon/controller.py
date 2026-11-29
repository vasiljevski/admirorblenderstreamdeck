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

import bpy
from bpy.app.handlers import persistent
import queue
import json
import platform
import time
import os
from . import tasks
from . import view_blender
from . import view_streamdeck

# Import models
from . import model_pages
from .model_actions_script import ActionScript
from .model_actions_tool import ActionTool, tools_check, active_tools_reset
from .model_actions_dial import ActionDial
from .model_actions_switch import ActionSwitch
from .model_actions_dialog import (
    ActionDialog,
    register as register_action_dialog,
    unregister as unregister_action_dialog,
)
from .model_actions_pie import (
    ActionPie,
    ActionPieGen,
    register as register_action_pie,
    unregister as unregister_action_pie,
)



############################################################################### 
#
# DEBUG

import logging
import tempfile
import sys

is_debug = False  # <<================= CHANGE TO FALSE FOR RELEASE
debug_interval = 6 if is_debug else 1
log_path = os.path.join(tempfile.gettempdir(), "dm_blender.log")

# 1. Create a custom logger
logger = logging.getLogger("DeckMania")
logger.propagate = False 

# 2. Set the overall threshold
if is_debug:
    logger.setLevel(logging.DEBUG)
else:
    logger.setLevel(logging.WARNING)

# 3. Create Formatter
formatter = logging.Formatter("%(asctime)s %(levelname)s:%(name)s:%(message)s")

# 4. FILE HANDLER (Always writes to dm_blender.log)
if not any(isinstance(h, logging.FileHandler) for h in logger.handlers):
    file_handler = logging.FileHandler(log_path, mode='w', encoding='utf-8')
    file_handler.setFormatter(formatter)
    logger.addHandler(file_handler)

# 5. CONSOLE HANDLER (Specifically targeting the System Console)
if not any(isinstance(h, logging.StreamHandler) and not isinstance(h, logging.FileHandler) for h in logger.handlers):
    # We target sys.stdout to ensure it appears in Blender's terminal
    console_handler = logging.StreamHandler(sys.stdout)
    console_handler.setFormatter(formatter)
    
    # During debug, make sure the handler itself allows DEBUG level
    if is_debug:
        console_handler.setLevel(logging.DEBUG)
    else:
        console_handler.setLevel(logging.WARNING)
        
    logger.addHandler(console_handler)

# Quick test to verify in console immediately
logger.warning("DeckMania Logger initialized and console output active.")

#
#
### DEBUG 


pie_manager = ActionPieGen()

interval = 0.5
page = None
new_page = None
buttons = None
action_checks_chunk = 0
action_check_counter = 0
action_checks = None  # Blender has to check states with interval
action_checks_i = 0
action_checks_force_all = False
action_checks_frequency = 0
action_checks_done = []
auto_page_switch = True
exec_queue = queue.Queue()  # Execs
checks_queue = queue.Queue()  # Checks
update_streamdeck_data = []
isActive = True
isRendering = False
isPlayback = False
isSubscribed = False
lenWindows = 1  # Default number of Blender's windows
openPage_timestamp = 0  # Debug timestamp for requesting logButtons
interval_timestamp = int(time.time())  # Debug timestamp for interval

page_check_counter = 0
page_check_frequency = 0
page_new = 0

instant_interval = 0.05
instant_queue = queue.Queue()

# Debug output colors
CEND = "\33[0m"
CBOLD = "\33[1m"
CRED = "\33[31m"
CGREEN = "\33[32m"
CYELLOW = "\33[33m"
CBLUE = "\33[34m"
CMAGENTA = "\33[35m"
CCYAN = "\33[36m"


############################################################################### 
#
# IS BLENDER ACTIVE WINDOW

import threading

match platform.system():
    case "Windows":
        import os
        import ctypes
        from ctypes import wintypes  # Explicitly import wintypes
    case "Darwin":
        import subprocess
isBlenderActiveMonitor = None
isBlenderActive = False

class Monitor(threading.Thread):
    def __init__(self, interval=0.5):
        super().__init__()
        self._stop_event = threading.Event()
        self.interval = interval

    def stop(self):
        self._stop_event.set()

    def run(self):
        global isBlenderActive  # Access the global flag
        while not self._stop_event.is_set():
            match platform.system():
                case "Windows":
                    try:
                        blender_id = os.getpid()
                        user32 = ctypes.windll.user32
                        fore_win = user32.GetForegroundWindow()
                        pid = ctypes.wintypes.DWORD()
                        user32.GetWindowThreadProcessId(fore_win, ctypes.byref(pid))
                        # Check if the PID of the foreground window matches Blender's PID
                        isBlenderActive = pid.value == blender_id
                    except Exception as e:
                        logger.error(f"Error checking active window on Windows: {e}")
                        isBlenderActive = False

                case "Darwin":
                    try:
                        # Use osascript to get the name of the active application
                        script = 'tell application "System Events" to get the name of the first process whose frontmost is true'
                        active_app = (
                            subprocess.check_output(["osascript", "-e", script])
                            .strip()
                            .decode("utf-8")
                        )

                        # Check if Blender is the active application
                        isBlenderActive = active_app.lower() == "blender"
                    except Exception as e:
                        logger.error(
                            f"Error checking active application on macOS: {e}"
                        )
                        isBlenderActive = False
                case _:
                    logger.warning("Unsupported OS")
                    isBlenderActive = False
            time.sleep(self.interval)

#
#
### IS BLENDER ACTIVE WINDOW 


############################################################################### 
# 
# RESET VARS

def get_prefs():
    """Da ucita preference za addon i vrati njihovu vrednost"""
    return bpy.context.preferences.addons[__package__].preferences

def queue_clear():
    global exec_queue, checks_queue
    with exec_queue.mutex:
        exec_queue.queue.clear()
    with checks_queue.mutex:
        checks_queue.queue.clear()

def clear_page_vars():
    """Kada treba pocistiti promenjive za stanja, kod otvaranja nove strane"""
    global buttons, action_checks, action_checks_i, update_streamdeck_data
    buttons = None
    active_tools_reset()
    action_checks = None
    action_checks_i = 0
    update_streamdeck_data = []
    # Clear all script requests
    queue_clear()

#
#
### RESET GLOBALS


############################################################################### 
#
# STREAMDECK INPUTS

def button_execute(id, event, data):
    """Da napravi script koji treba da se izvrsi na klik"""
    execute_script = None
    if not buttons:
        return None
    for button in buttons:
        if id == button.id:
            execute_script = button.execute(data)
    return execute_script


def log_buttons_parse(buttons_log):
    """Pravi listu dugmadi od log_buttons niza dobijenog iz Stream Deck-a"""
    buttons = []
    action_checks = []
    # PIE need to close existing menus
    pie_manager.unregister()
    for button_id, button_payload in buttons_log.items():
        type = button_payload.get("type")
        if type:
            match type:
                case "com.deckmania.blender.script":
                    buttons.append(ActionScript(button_payload))
                case "com.deckmania.blender.tool":
                    buttons.append(ActionTool(button_payload))
                case "com.deckmania.blender.dial":
                    new_dial = ActionDial(button_payload)
                    buttons.append(new_dial)
                    if new_dial.checks:
                        action_checks.append(new_dial)
                case "com.deckmania.blender.switch":
                    new_switch = ActionSwitch(button_payload)
                    buttons.append(new_switch)
                    if new_switch.stateVar != "":
                        action_checks.append(new_switch)
                case "com.deckmania.blender.dialog":
                    new_dialog = ActionDialog(button_payload)
                    buttons.append(new_dialog)
                    if new_dialog.prop != "":
                        action_checks.append(new_dialog)
                case "com.deckmania.blender.pie":
                    new_pie = ActionPie(button_payload)
                    buttons.append(new_pie)
                    if new_pie.prop != "":
                        action_checks.append(new_pie)
                    # PIE treba da generise nove menije
                    pie_manager.add_pie(button_payload)

    pie_manager.register()
    return {"buttons": buttons, "action_checks": action_checks}


def view_streamdeck_receive(payload):
    """
    Handles incoming requests from Stream Deck.
    Requests arrive from the view streamdeck module, which acts as a WebSocket
    bridge with Stream Deck and runs in a separate thread.

    conn_close: triggered when the connection drops and needs to reconnect
    log_buttons: triggered when button data arrives upon opening a page or folder
    script, tool, switch, dialog: triggered when a button is pressed

    WARNING:
    Messages received from Stream Deck are executed from a background thread,
    so Blender API functions cannot be called directly.
    """
    global buttons, action_checks, exec_queue, checks_queue, action_checks_force_all
    id = payload.get("id")
    event = payload.get("event")
    data = payload.get("data")
    
    logger.info(
        f"<<<=== DM > CTRL > RECEIVED FROM STREAMDECK: \n\tID: {id}\n\tEvent: {event}\n\tData: {data}\n"
    )

    match event:
        case "conn_close":
            tasks.set_active_task("reconnect")
        case "log_buttons":
            if is_debug:
                ms = int(time.time() * 1000) - openPage_timestamp
                logger.debug(
                    f"<<<=== DM > RECEIVED FROM STREAMDECK > Buttons received in {ms}ms."
                )
            parsed_buttons = log_buttons_parse(data)
            buttons = parsed_buttons["buttons"]
            action_checks = parsed_buttons["action_checks"]
        case "script" | "tool" | "dial" | "switch" | "dialog" | "pie":
            if event in ["dial","switch","dialog","pie"]:
                # Calling a Switch force action checks
                action_checks_force_all = True
            execute_script = button_execute(id, event, data)
            if execute_script:
                exec_queue.put(execute_script)
                # Add action check after execution
                if event in ["dial","switch","dialog","pie"]:
                    for button in buttons:
                        if id == button.id:
                            script = button.checkScript
                            if script:
                                checks_queue.put(script)

#
#
### STREAMDECK INPUTS



###############################################################################
#
# BLENDER INPUTS

def check_change_for_tools():
    """Check tools"""
    output = tools_check(buttons)
    if output:
        update_streamdeck_data.extend([output])


def check_change_for_actions(action_checks, data):
    """Check for changes on switches i dijalogs"""
    logger.info(f"<<<=== DM > CTRL > CHECK CHANGE FOR ACTION:\n{json.dumps(data)}")
    output = None
    for button in action_checks:
        if button.id == data["id"]:
            output = button.check_change(data)
    return output


def view_blender_receive(payload):
    """
    Handles incoming requests from Blender.
    Requests arrive from the view blender module, which also contains
    the operator for executing exec_queue.

    obj_type, obj_mode, workspace: subscription reports a change
    tool: subscription reports a change
    dial, switch, dialog: state check values
    button_show: triggered on error to display a warning on Stream Deck
    """
    global update_streamdeck_data, new_page
    task_active = tasks.get_active_task()
    if view_streamdeck.SERVER != None and (task_active["name"] == "page_ready"):
        logger.info(
            f"<<<=== DM > CTRL > RECEIVED FROM BLENDER:\n{json.dumps(payload)}"
        )
        event = payload.get("event")
        data = payload.get("data")
        match event:
            case "tool":
                if tasks.get_active_task() == "working":
                    return
                check_change_for_tools()
            case "dial" | "switch" | "dialog" | "pie":
                if tasks.get_active_task() == "working":
                    return
                output = check_change_for_actions(action_checks, data)
                if output:
                    update_streamdeck_data.extend([output])
            case "button_show":
                update_streamdeck_data.extend(
                    [{"event": "button_show", "data": payload["data"]}]
                )
#
#
### BLENDER INPUTS



###############################################################
#
# INTERVAL

def exec_interval():
    """
    Since scripts are triggered by a separate WebSocket thread,
    marshaling execution back to Blender's main thread is handled via a global queue and an interval timer.

    This interval is the core of the controller—everything passes through it.
    It is strictly required as a bridge between the main thread and the WebSocket bridge thread.

    Must check if Blender is active, otherwise context override crashes.
    If inactive, suspend further interval execution and deactivate the profile.
    To avoid flooding Stream Deck, send the inactive status only once and slow down the interval.
    """

    global instant_queue, interval, lenWindows, isSubscribed, isActive, page, new_page, buttons, action_checks, action_checks_done, action_checks_i, action_check_counter, action_checks_chunk, action_checks_frequency, auto_page_switch, action_checks_force_all, exec_queue, update_streamdeck_data, openPage_timestamp, interval_timestamp, page_check_counter, page_check_frequency, page_new

    # Wait instant executions
    if not instant_queue.empty():
        logger.info(f"DM > CTRL > INTERVAL > Instant interval override.")
        return interval

    state = isBlenderActive
    logger.info(f"DM > CTRL > INTERVAL > Is Blender active: {state}")
    if state != isActive:
        logger.info(f"DM > CTRL > INTERVAL > Blender state changed: {state}")
        if state is False:
            msg = {
                "event": "isBlenderActive",
                "data": {"state": state},
                "timestamp": int(time.time() * 1000),
            }
            view_streamdeck.send_to_streamdeck(msg)
        elif state is True:
            tasks.set_active_task("connect")
        isActive = state
    if not isActive or isRendering:
        logger.info(
            f"DM > CTRL > INTERVAL > Interval paused (isActive: {isActive}, isRendering: {isRendering}, isPlayback: {isPlayback})"
        )
        return interval * 4  # Da uspori interval

    """
    Re-checking is required when closing Blender windows.
    For example, standard dialogs like Save As, Append, Link, or Import/Export open a new window.
    """
    tmp_len = len(bpy.context.window_manager.windows)
    if lenWindows != tmp_len:
        if lenWindows > tmp_len:
            logger.info("DM > CTRL > INTERVAL > Windows Closed")
            page = None  # Da ponovo ucita stranu
            tasks.set_active_task("open_page")
        lenWindows = tmp_len
        return interval
    task_active = tasks.get_active_task()
    if is_debug:
        ms = int(time.time() * 1000 - interval_timestamp)
        logger.debug(
            f'=== DM > CTRL > INTERVAL > Active Task: {task_active["name"]}, Last Interval: {ms}ms ==='
        )
        interval_timestamp = int(time.time() * 1000)

    """
    Using if statements instead of match because tasks are chronological,
    allowing multiple tasks to be processed in a single run.
    Any tasks that cannot be handled immediately will be processed in subsequent
    iterations when conditions are met.
    For this to work, task_active must be updated upon state changes.
    """
    if task_active["name"] == "register":
        isSubscribed = False
        if tasks.register_check():
            task_active = tasks.set_task_state("FINISHED")
    if task_active["name"] == "reconnect":
        view_blender.statusbar("ALERT: Blender is NOT CONNECTED to the Streamdeck!")
        task_active = tasks.set_task_state("FINISHED")
    if task_active["name"] == "connect":
        if task_active["state"] == "STARTING":
            page = None  # Da ponovo ucita stranu
            if view_streamdeck.SERVER == None:
                view_streamdeck.ensure_thread_is_running()  # Thread starting
        if view_streamdeck.SERVER != None:
            view_blender.statusbar("INFO: Blender is connected to the Streamdeck...")
            task_active = tasks.set_task_state("FINISHED")
    if task_active["name"] == "init_page_checks":
        if not isSubscribed:
            if view_blender.subsriptions_init():
                isSubscribed = True
        else:
            view_blender.reset_pages_states()  # Force page states
            task_active = tasks.set_task_state("FINISHED")

    if task_active["name"] == "open_page":
        """
        At the start, it reads new_page; if they differ, it requests opening the page.
        In the RUNNING state, it waits for buttons, then sets page == new_page and FINISH.
        """

        if task_active["state"] == "STARTING":
            prefs = get_prefs()
            action_checks_frequency = prefs.action_checks_frequency
            action_checks_chunk = prefs.action_checks_chunk
            interval = prefs.interval * debug_interval
            auto_page_switch = prefs.auto_page_switch
            clear_page_vars()
            openPage_timestamp = int(time.time() * 1000)
            msg = {
                "event": "openPage",
                "data": {"page": page_new},
                "timestamp": int(time.time() * 1000),
            }
            view_streamdeck.send_to_streamdeck(msg)
            message = ""
            message += f"Wait for the Stream Deck page to be opened..."
            view_blender.statusbar(message, 20)
            
        elif buttons:
            page = page_new
            task_active = tasks.set_task_state("FINISHED")

    if task_active["name"] == "log_buttons":
        if task_active["state"] == "STARTING":
            task_active = tasks.set_task_state("FINISHED")
    if task_active["name"] == "page_ready":
        if task_active["state"] == "STARTING":
            check_change_for_tools()
            action_checks_force_all = (
                True  # Force all checks after page is loaded
            )
        while not exec_queue.empty():
            try:
                data = exec_queue.get_nowait()
                if data:
                    view_blender.exec_scripts(data)
            except Exception as e:
                logger.error(f"DM > INTERVAL > Exec Queue Error: {e}")
        """
        Checks whether any button information needs to be updated.
        Batched together to avoid flooding the communication channel with requests.
        """
        if len(update_streamdeck_data) > 0:
            msg = {
                "event": "updateStreamdeck",
                "data": update_streamdeck_data,
                "timestamp": int(time.time() * 1000),
            }
            view_streamdeck.send_to_streamdeck(msg)
            update_streamdeck_data = []
        """
        Polls a subset of variables per interval cycle to minimize performance overhead.
        Continuous checks from the interval timer are necessary.
        While Blender's msgbus subscriptions were evaluated, they proved unreliable 
        across too many edge cases. 
        
        Instead, properties are processed in chunks cyclically. 
        The `action_checks_done` check is used to handle repeating button IDs.
        """

        action_checks_done = []

        # Increment the check counter
        action_check_counter += 1

        # Proceed with the checks if action_checks is not empty
        if action_checks:
            action_checks_count = len(action_checks)

            if action_checks_count > 0:
                if action_checks_force_all:  # If forced to check all
                    logger.info(f"DM > CTRL > INTERVAL > Checks Force All")
                    for check in action_checks:
                        try:
                            script = check.checkScript
                            if script:
                                checks_queue.put(script)
                        except Exception as e:
                            logger.error(
                                f"DM > CTRL > INTERVAL > Error processing check: {e}"
                            )
                    action_checks_force_all = False
                    action_check_counter = 0

                elif (
                    action_check_counter >= action_checks_frequency
                ):  # Check in smaller chunks
                    for _ in range(action_checks_chunk):
                        try:  # In case chunks are larger than the number of checks
                            button = action_checks[action_checks_i]
                            script = button.checkScript
                            id = button.id
                            if script and not id in action_checks_done:
                                checks_queue.put(script)
                                if id:
                                    action_checks_done.append(id)
                        except Exception as e:
                            logger.error(
                                f"DM > CTRL > INTERVAL > Error processing check: {e}"
                            )

                        action_checks_i += 1
                        if action_checks_i >= len(action_checks):
                            action_checks_i = (
                                0  # Loop through the list again if the end is reached
                            )
                    action_check_counter = 0

        # Process scripts in the queue
        while not checks_queue.empty():
            try:
                data = checks_queue.get_nowait()
                if data:
                    # Assuming view_blender.exec_scripts is defined elsewhere in your code
                    view_blender.exec_scripts(data)
            except Exception as e:
                logger.error(f"DM > CTRL > INTERVAL > Checks Queue Error: {e}")

        # PAGE CHECK
        if auto_page_switch == True:
            # view_blender.check_pages_states()
            # Increment the check counter
            page_check_counter += 1
            page_check_frequency = action_checks_frequency
            if (
                    page_check_counter >= page_check_frequency
                ):
                page_new = model_pages.get_page()
                if page != page_new:
                    tasks.set_active_task("open_page")
                page_check_counter = 0
                logger.info(
                    f"DM > CTRL > INTERVAL > Check Page: {page}, new: {page_new}"
                )

    if task_active["state"] == "STARTING":
        task_active = tasks.set_task_state("RUNNING")

    logger.info(
        f"DM > CTRL > INTERVAL > Task: {task_active['name']}, State: {task_active['state']}, Page: {page}"
    )

    return interval

#
#
### INSTANT


###############################################################
#
#                      INSTANT INTERVAL
#
def exec_instant_interval():
    """
    For instant requests
    """
    global instant_queue

    if not isActive or isRendering:
        logger.info(
            f"DM > CTRL > INSTANT > Interval paused (isActive: {isActive}, isRendering: {isRendering}, isPlayback: {isPlayback})"
        )
        return instant_interval * 40  # Slow the interval if inactive or rendering

    while not instant_queue.empty():
        try:
            logger.info(
                f"DM > CTRL > INSTANT > EXECUTE"
            )
            data = instant_queue.get_nowait()
            if data:
                view_blender.exec_scripts(data)
        except Exception as e:
            logger.error(f"DM > INSTANT > Exec Queue Error: {e}")
        
    return instant_interval


@persistent
def on_load(dummy):
    """
    Opening a new file stops the interval, requiring the entire task processing
    sequence to be restarted.
    """
    if not bpy.app.timers.is_registered(exec_interval):
        bpy.app.timers.register(exec_interval, first_interval=interval)
        
    if not bpy.app.timers.is_registered(exec_instant_interval):
        bpy.app.timers.register(exec_instant_interval, first_interval=instant_interval)

    tasks.set_active_task("register")


@persistent
def on_save(dummy):
    """
    File saving can occasionally disrupt subscriptions. 
    As a fallback, it attempts to re-add the subscription, and if that fails,
    it restarts the connection and page initialization process.
    """
    if not view_blender.subsriptions_init():
        tasks.set_active_task("init_page_checks")


@persistent
def set_render_state_true(scene):
    global isRendering
    isRendering = True


@persistent
def set_render_state_false(scene):
    global isRendering
    isRendering = False


@persistent
def set_playback_state_true(scene):
    global isPlayback
    isPlayback = True


@persistent
def set_playback_state_false(scene):
    global isPlayback
    isPlayback = False


def register():
    """
    The controller loads everything except preferences and registers Blender handlers
    used by tasks and for pausing the interval timer.
    """
    logger.info(f"DM > CTRL > Controller Register")
    global isBlenderActiveMonitor
    bpy.app.timers.register(exec_interval, first_interval=interval)
    bpy.app.handlers.load_post.append(on_load)
    bpy.app.handlers.save_post.append(on_save)
    bpy.app.handlers.render_init.append(set_render_state_true)
    bpy.app.handlers.render_cancel.append(set_render_state_false)
    bpy.app.handlers.render_complete.append(set_render_state_false)
    bpy.app.handlers.animation_playback_pre.append(set_playback_state_true)
    bpy.app.handlers.animation_playback_post.append(set_playback_state_false)

    tasks.register()

    view_blender.register()
    view_streamdeck.register()

    model_pages.register()

    register_action_dialog()
    register_action_pie()

    if isBlenderActiveMonitor == None:
        isBlenderActiveMonitor = Monitor(interval=0.5)
        isBlenderActiveMonitor.start()

    bpy.app.timers.register(exec_instant_interval, first_interval=instant_interval)


def unregister():
    logger.info("DM > CTRL > Controller Unregister")
    global isBlenderActiveMonitor

    if bpy.app.timers.is_registered(exec_interval):
        bpy.app.timers.unregister(exec_interval)
    bpy.app.handlers.load_post.remove(on_load)
    bpy.app.handlers.save_post.remove(on_save)
    bpy.app.handlers.render_init.remove(set_render_state_true)
    bpy.app.handlers.render_cancel.remove(set_render_state_false)
    bpy.app.handlers.render_complete.remove(set_render_state_false)
    bpy.app.handlers.animation_playback_pre.remove(set_playback_state_true)
    bpy.app.handlers.animation_playback_post.remove(set_playback_state_false)

    tasks.unregister()

    view_blender.unregister()
    view_streamdeck.unregister()

    model_pages.unregister()

    unregister_action_dialog()
    unregister_action_pie()

    if isBlenderActiveMonitor != None:
        isBlenderActiveMonitor.stop()
        isBlenderActiveMonitor.join()
        isBlenderActiveMonitor = None

    if bpy.app.timers.is_registered(exec_instant_interval):
        bpy.app.timers.unregister(exec_instant_interval)
