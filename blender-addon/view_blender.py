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
# from . import controller

import time
import json

import logging
logger = logging.getLogger("DeckMania")

override = None
prev_message = None


# Bojadisanje outputa
CEND = "\33[0m"
CBOLD = "\33[1m"
CRED = "\33[31m"
CBLEND = "\33[33m"

obj_type = None
obj_mode = None
workspace_name = None


class DMSB_Execute_Script(bpy.types.Operator):

    bl_idname = "dmsb.execute_scripts"
    bl_label = "DeckMania Execute Scripts"
    bl_options = {"UNDO"}

    id: bpy.props.StringProperty(name="Id", default="")
    coords: bpy.props.StringProperty(name="Coords", default="")
    type: bpy.props.StringProperty(name="Type", default="")
    area: bpy.props.StringProperty(name="Area", default="")
    script: bpy.props.StringProperty(name="Script", default="")
    redraw: bpy.props.BoolProperty(name="Id", default=False)

    def execute(self, context):
        if override != None:
            try:
                compiled = compile(self.script, "", "exec")
                with bpy.context.temp_override(**override["context"]):
                    exec(compiled, globals())
                if self.redraw:
                    override["context"]["area"].tag_redraw()
            except Exception as e:
                logger.error(
                    f"DM > BLENDER > EXEC SCRIPTS > Execute Script Error: {e}"
                )
                print(
                    f"DECKMANIA FOR BLENDER > Execute Script Error: {e}"
                )
                message = ""
                message += f"Coords:{self.coords} | "
                message += f"Type:{self.type} | "
                message += f"Area:{self.area} | "
                message += f"{str(e)}"
                statusbar(message, 20)
                # Send error to Stream Deck
                event = "button_show"
                data = dict()
                data["id"] = self.id
                data["value"] = "alert"
                send_to_controller(event, data)
        else:  
            logger.error(
                f"DM > BLENDER > EXEC SCRIPTS > Execute Script Error: area {self.area} not found in current context."
            )
            message = ""
            message += f"Coords:{self.coords} | "
            message += f"Type:{self.type} | "
            message += f"Area:{self.area} | "
            message += f"Area {self.area} not found in current context."
            statusbar(message, 20)
        return {"FINISHED"}


class DMSB_Get_Context_Data(bpy.types.Operator):

    bl_idname = "dmsb.get_context_data"
    bl_label = "DeckMania Get Context Data"

    area_type: bpy.props.StringProperty(name="Area Type", default="CURSOR")

    def invoke(self, context, event):
        global override
        override = None
        override_count = 0

        if self.area_type == "CURSOR":
            target_areas = None
        else:
            target_areas = self.area_type.split("|")

        try:
            for area in bpy.context.screen.areas:

                if target_areas and area.type not in target_areas:
                    continue

                override_count += 1
                area_id = f"area_{override_count}_{area.x}_{area.y}"

                # Distance of the cursor from the area center
                center_x = area.x + area.width / 2
                center_y = area.y + area.height / 2
                dif_x = abs(event.mouse_x - center_x)
                dif_y = abs(event.mouse_y - center_y)

                # Context definition
                ctx = {
                    "window": bpy.context.window,
                    "screen": bpy.context.window.screen,
                    "area": area,
                    "region": next(r for r in area.regions if r.type == "WINDOW"),
                    "space_data": area.spaces.active,
                }

                if override is None or (dif_x + dif_y) < (override["dif_x"] + override["dif_y"]):
                    override = {
                        "id": area_id,
                        "dif_x": dif_x,
                        "dif_y": dif_y,
                        "context": ctx
                    }

        except Exception as e:
            logger.error(f"DM > BLENDER > GET CONTEXT DATA Error: {e}")

        if override:
            logger.info(f'DM > BLENDER > GET CONTEXT DATA: {override["context"]["area"].type}')
        else:
            logger.info("No context area found")

        return {"FINISHED"}



def exec_scripts(data):
    """
    Executes the script in the appropriate context.
    Interestingly, executing the script from a standard operator, when implemented as intended, 
    causes Blender to crash periodically, whereas it works reliably from a regular function.
    Go figure...
    """
    global prev_message
    deviceId = data.get("deviceId")
    id = data.get("id")
    coords = str(data.get("coords"))
    type = data.get("type")
    area = data.get("area")
    script = data.get("script")
    undo = data.get("undo")
    redraw = data.get("redraw")
    if not deviceId and not id and not coords and not type and not area and not script:
        logger.error(
            "DM > BLENDER > EXEC > Execute Script Error: Missing necessary button data"
        )
        logger.error(f"DEVICEID: {deviceId}")
        logger.error(f"ID: {id}")
        logger.error(f"COORDS: {coords}")
        logger.error(f"TYPE: {type}")
        logger.error(f"AREA: {area}")
        logger.error(f"SCRIPT: {script}")
        return
    logger.info(f"┌────────────────────────────────────────────────────")
    logger.info(f"│ DM > BLENDER > EXEC > Execute Script for {str(coords)}")
    logger.info(f"│ Type: {type}, Area: {area}, Redraw: {redraw}")
    logger.info(f"├────────────────────────────────────────────────────")
    for line in script.splitlines():
        logger.info(f"│ {line}")
    logger.info(f"└────────────────────────────────────────────────────")
    bpy.ops.dmsb.get_context_data("INVOKE_DEFAULT", area_type=area)
    bpy.ops.dmsb.execute_scripts(
        "EXEC_DEFAULT",
        undo,
        id=id,
        coords=coords,
        type=type,
        area=area,
        script=script,
        redraw=redraw,
    )


def statusbar(message, duration=5):
    global prev_message
    if prev_message != message:  # Prevent repeating the same message

        def clear_message():
            bpy.context.workspace.status_text_set(None)

        bpy.context.workspace.status_text_set(text=message)
        bpy.app.timers.register(lambda: clear_message(), first_interval=duration)
    prev_message = message


def popup(message, title="DeckMania Info", icon="NONE"):
    def draw(self, context):
        split = message.split("<br/>")
        for line in split:
            self.layout.label(text=line)

    bpy.context.window_manager.popup_menu(draw, title=title, icon=icon)


def reset_pages_states():
    logger.info(f"------------------- DM > BLENDER > RESET PAGE STATES")
    obj_type = None
    obj_mode = None
    workspace_name = None


def send_to_controller(event, data):
    logger.info(f"DM > BLENDER > SEND TO CONTROLLER: {event, data}")
    from .controller import view_blender_receive
    payload = dict()
    payload["event"] = event
    payload["data"] = data
    view_blender_receive(payload)


def changed(args):
    logger.info(f"DM > BLENDER > CHANGED: {args}")
    data = dict()
    send_to_controller(args, data)


def subsriptions_init():
    try:
        logger.info("DM > BLENDER > SUBSRIPTIONS INIT")

        init_msgbuses = [
            {
                "key": (bpy.types.WorkSpace, "tools"),
                "notify": changed,
                "args": ("tool",),
            },
        ]
        for mb in init_msgbuses:
            bpy.msgbus.subscribe_rna(
                key=mb["key"],
                owner=bpy,
                args=mb["args"],
                notify=mb["notify"],
                options={
                    "PERSISTENT",
                },
            )
        return True
    except Exception as e:
        logger.error(f"DM > BLENDER > SUBSRIPTIONS INIT > Error:{str(e)}")
        return False


def register():
    logger.info("DM > BLENDER > View Blender Register")

    bpy.utils.register_class(DMSB_Get_Context_Data)
    bpy.utils.register_class(DMSB_Execute_Script)


def unregister():
    logger.info("DM > BLENDER > View Blender Unregister")

    bpy.utils.unregister_class(DMSB_Get_Context_Data)
    bpy.utils.unregister_class(DMSB_Execute_Script)
