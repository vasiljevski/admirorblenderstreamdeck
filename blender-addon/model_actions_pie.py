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
import json
import logging
logger = logging.getLogger("DeckMania")
import math
import time
from mathutils import Vector

from .model_actions import Action
from . import controller


class DMSB_OT_PieGesture(bpy.types.Operator):
    """
    Gesture operator: opens a pie menu and detects a swipe within a brief time window.
    """
    bl_idname = "wm.dmsb_pie_gesture"
    bl_label = "DMSB Pie Gesture"
    bl_options = {"BLOCKING", "INTERNAL", "GRAB_CURSOR"}

    pie_name: bpy.props.StringProperty(default="")
    pie_config_data: bpy.props.StringProperty(default="{}")

    # tweakable parameters
    SWIPE_THRESHOLD = 40.0    # pixels
    SWIPE_WINDOW = 0.8        # seconds: only allow swipe within this time after opening

    def invoke(self, context, event):
        if not self.pie_name:
            self.report({'ERROR'}, "Pie menu name not provided.")
            return {'CANCELLED'}

        # mark start
        self.start_mouse = Vector((event.mouse_region_x, event.mouse_region_y))
        self.start_time = time.time()

        # instance-level swipe flag
        self.swipe_released = False

        # open the actual pie menu
        try:
            bpy.ops.wm.call_menu_pie(name=self.pie_name)
        except RuntimeError as e:
            self.report({'ERROR'}, f"Failed to open Pie Menu: {e}")
            return {'CANCELLED'}

        # instance-level timer
        self._timer = context.window_manager.event_timer_add(0.05, window=context.window)
        context.window_manager.modal_handler_add(self)
        return {'RUNNING_MODAL'}

    def _cleanup(self, context):
        try:
            if hasattr(self, "_timer") and self._timer:
                context.window_manager.event_timer_remove(self._timer)
        except Exception:
            pass
        self._timer = None

    def modal(self, context, event):
        # cancel on ESC or right mouse
        if event.type in {'RIGHTMOUSE', 'ESC'}:
            self._cleanup(context)
            return {'CANCELLED'}

        if self.swipe_released:
            # if swipe disabled, finish modal after timer expires
            if event.type == 'TIMER' and (time.time() - self.start_time > self.SWIPE_WINDOW):
                self._cleanup(context)
                return {'FINISHED'}
            return {'RUNNING_MODAL'}

        # mouse movement handling
        if event.type == 'MOUSEMOVE':
            cur = Vector((event.mouse_region_x, event.mouse_region_y))
            delta = cur - self.start_mouse

            if delta.length >= self.SWIPE_THRESHOLD and (time.time() - self.start_time <= self.SWIPE_WINDOW):
                
                if self._handle_swipe(delta.x, delta.y, context):
                    self._cleanup(context)
                    return {'FINISHED'}

            if time.time() - self.start_time > self.SWIPE_WINDOW:
                self.swipe_released = True
                self._cleanup(context)
                return {'FINISHED'}

            return {'RUNNING_MODAL'}

        # left mouse released
        if event.type == 'LEFTMOUSE' and event.value == 'RELEASE':
            self.swipe_released = True
            self._cleanup(context)
            return {'FINISHED'}

        # timer tick
        if event.type == 'TIMER':
            if time.time() - self.start_time > self.SWIPE_WINDOW:
                self.swipe_released = True
                self._cleanup(context)
                return {'FINISHED'}

        return {'RUNNING_MODAL'}


    def _safe_load_json(self, text):
        if isinstance(text, (dict, list)):
            return text
        if not isinstance(text, str):
            raise ValueError("Not a JSON string")
        try:
            return json.loads(text)
        except Exception:
            stripped = text.strip()
            if (stripped.startswith("'") and stripped.endswith("'")) or (stripped.startswith('"') and stripped.endswith('"')):
                inner = stripped[1:-1]
                try:
                    return json.loads(inner)
                except Exception:
                    pass
        raise ValueError("Unable to parse JSON input")


    def _handle_swipe(self, dx, dy, context):
        try:
            # 1. Parse the entire payload (pie_config_data).
            # This is a dictionary containing all keys, including 'config' as a list.
            button_payload = self._safe_load_json(self.pie_config_data)
        except Exception as e:
            try:
                button_payload = json.loads(self.pie_config_data.replace("\\'", "'"))
            except Exception as e_inner:
                self.report({'ERROR'}, f"Bad pie_config_data: {e_inner}")
                logger.error(f"Failed to parse button_payload: {e}")
                return

        if not isinstance(button_payload, dict):
            self.report({'ERROR'}, "Invalid button payload received.")
            return
        
        settings = button_payload.get("settings", {})
        
        # 2. Extracting slot configuration
        pie_config = button_payload.get("config", []) 
        
        if isinstance(pie_config, str):
            try:
                pie_config = self._safe_load_json(pie_config)
            except Exception:
                logger.warning("Config was string and failed secondary parsing.")
                pie_config = []

        if not isinstance(pie_config, list):
            logger.warning("Pie config is not a list, defaulting to empty.")
            pie_config = []

        # Filling empty slots up to 8
        pie_config_len = len(pie_config)
        while pie_config_len < 8:
            pie_config.append({"placeholder_id": f"auto_fill_{pie_config_len}", "data": ""})

        # Map indices to Blender's swipe order
        BLENDER_TO_YOUR_INDEX = [1, 5, 3, 4, 0, 6, 2, 7]
        pie_config = [pie_config[i] for i in BLENDER_TO_YOUR_INDEX]

        angle_deg = (math.degrees(math.atan2(dy, dx)) + 360.0) % 360.0
        slot = int((angle_deg + (360.0/8.0)/2.0) / (360.0/8.0)) % 8
        angle_formatted = f"{angle_deg:.2f}"
        logger.info(f"Swipe angle {angle_formatted} -> slot {slot}")

        if 0 <= slot < pie_config_len:
            slot_item_wrapper = pie_config[slot]
            slot_item = slot_item_wrapper.get("data")
            
            if isinstance(slot_item, dict) and slot_item.get("script") and isinstance(slot_item.get("script"), str) and slot_item.get("script").strip():

                script_text = "bpy.context.window.screen = bpy.context.window.screen\n"
                script_text += slot_item.get("script")
                
                payload = {
                    "deviceId": button_payload.get("deviceId"),
                    "id": button_payload.get("id"),
                    "coords": button_payload.get("coords"),
                    "type": button_payload.get("type"),
                    "area": button_payload.get("area", settings.get("area", "VIEW_3D")), 
                    "script": script_text,
                    "undo": True,
                    "redraw": False
                }

                controller.exec_queue.put(payload)
                logger.info(f"Fired slot {slot} (Index: {BLENDER_TO_YOUR_INDEX[slot]})\n{payload}")
                return True

        logger.info(f"Swipe selected empty or invalid slot {slot}. angle={angle_formatted}")
        return False


class ActionPie(Action):
    """Object for a Pie Menu button."""

    def __init__(self, pie_payload):
        super().__init__(pie_payload)
        self.value = None
        self.name = pie_payload["settings"].get("name")
        self.propScript = pie_payload["settings"].get("propScript")
        self.prop = pie_payload["settings"].get("prop")
        self.checkScript = self.make_check_script()

    def release(self):
        pass

    def execute(self, data):
        """
        When keyDown: invoke the gesture operator which opens the pie and listens for swipe.
        """
        if data['keyEvent'] == 'keyDown':
            
            # 1. Get config as object
            config_data = data.get("config")
            if isinstance(config_data, str):
                try:
                    data["config"] = json.loads(config_data)
                except json.JSONDecodeError as e:
                    logger.error(f"Failed to parse config string in ActionPie.execute: {e}")
                    data["config"] = [] 
            elif config_data is None:
                data["config"] = []

            # 2. Combine button data with event data (data)
            # self.attributes_payload() returns a dict with id, deviceId, type, coords
            button_attrs = self.attributes_payload()
            
            data.update(button_attrs) 

            # 3. Serialize the entire (now complete) 'data' dictionary
            full_payload_json = json.dumps(data)
            json_repr = repr(full_payload_json) 

            # 4. Prepare and send the command to Blender
            # We use the original payload (without additional attributes) for instant_queue
            payload = self.attributes_payload() 
            class_name = "DMSB_MT_Pie_" + payload["id"]
            
            payload["script"] = (
                f"bpy.ops.wm.dmsb_pie_gesture('INVOKE_DEFAULT', "
                f"pie_name='{class_name}', pie_config_data={json_repr})"
            )
            payload["undo"] = False
            controller.instant_queue.put(payload)

        return None

    def make_check_script(self):
        if self.propScript or self.prop:
            script = (
                f"{self.propScript}\n"
                f"data = dict()\n"
                f"data['id'] = '{self.id}'\n"
                f"data['value'] = {self.prop}\n"
                "send_to_controller('pie',data)\n"
            )
            payload = self.attributes_payload()
            payload["script"] = script
            payload["undo"] = False
            return payload
        return None

    def check_change(self, data):
        output = None
        if self.value != data["value"]:
            payload = dict()
            payload["deviceId"] = self.deviceId
            payload["id"] = self.id
            payload["type"] = self.type
            title = ""
            if self.name != "":
                title = self.name + "\n"
            payload["value"] = title + str(data["value"])
            output = {"event": "update_pie", "data": payload}
        self.value = data["value"]
        return output

# ----------------------------------------------------------------------
# DMSB_OP_Pie_Operator
# ----------------------------------------------------------------------
class DMSB_OP_Pie_Operator(bpy.types.Operator):
    bl_idname = "wm.dmsb_op_pie_operator"
    bl_label = "DeckMania Pie Menu Operator"
    bl_description = "DeckMania Pie Menu Operator"
    bl_options = {"UNDO"}

    id: bpy.props.StringProperty(default="")
    script: bpy.props.StringProperty(default="")
    button_payload: bpy.props.StringProperty(default="")

    def execute(self, context):
        logger.info(f"DM > ACTION PIE > Operator execute")
        button_payload = json.loads(self.button_payload)
        payload = {
            "deviceId": button_payload.get("deviceId"),
            "id": button_payload.get("id"),
            "coords": button_payload.get("coords"),
            "type": button_payload.get("type"),
            "area": button_payload["settings"].get("area"),
        }
        payload["script"] = self.script
        payload["undo"] = True
        payload["redraw"] = False
        controller.exec_queue.put(payload)
        return {"FINISHED"}

# ----------------------------------------------------------------------
# ActionPieGen
# ----------------------------------------------------------------------
class ActionPieGen:
    def __init__(self):
        self.pies = []
        self._registered_classes = []
        self.addon_keymaps = []

    def make_draw(self, config, id, button_payload):
        def draw(self, context):
            layout = self.layout
            pie_layout = layout.menu_pie()
            for slot in config:
                data = slot.get("data")
                if data and isinstance(data, dict) and all(k in data for k in ("name", "icon", "script")):
                    op = pie_layout.operator("wm.dmsb_op_pie_operator", text=data["name"], icon=data["icon"])
                    op.script = data["script"]
                    op.id = id
                    op.button_payload = button_payload
                else:
                    col = pie_layout.column()
                    col.label(text=" ")
        return draw

    def add_pie(self, button_payload: dict):
        pie_settings = button_payload.get("settings")
        pie_id = button_payload.get("id")
        pie_label = pie_settings.get("name")
        pie_config_string = pie_settings.get("config")
        pie_config = {}
        if pie_config_string:
            try:
                pie_config = json.loads(pie_config_string)
            except json.JSONDecodeError as e:
                logger.error(f"DM > ACTION PIE > Error decoding pie config JSON: {e}")
        pie_idname = "DMSB_MT_Pie_" + (str(pie_id) if pie_id is not None else "unknown")
        pie_button_payload = json.dumps(button_payload)
        self.pies.append({
            "id": pie_id,
            "idname": pie_idname,
            "label": pie_label,
            "config": pie_config,
            "button_payload": pie_button_payload
        })

    def register(self):
        for pie in self.pies:
            id = pie["id"]
            idname = pie["idname"]
            label = pie["label"]
            config = pie["config"]
            button_payload = pie["button_payload"]
            if not isinstance(idname, str) or not idname.strip():
                logger.warning(f"DM > ACTION PIE > Skipping pie menu: invalid idname: {idname}")
                continue
            if not isinstance(config, list):
                logger.warning(f"DM > ACTION PIE > Skipping pie menu '{idname}': config must be a list")
                continue
            if not label:
                label = " "
            class_attrs = {
                "bl_idname": idname,
                "bl_label": label,
                "draw": self.make_draw(config, id, button_payload),
            }
            DynamicClass = type(idname, (bpy.types.Menu,), class_attrs)
            # unregister if exists
            try:
                if DynamicClass in self._registered_classes:
                    bpy.utils.unregister_class(DynamicClass)
            except Exception:
                pass
            bpy.utils.register_class(DynamicClass)
            self._registered_classes.append(DynamicClass)

    def unregister(self):
        for cls in reversed(self._registered_classes):
            try:
                bpy.utils.unregister_class(cls)
            except Exception:
                pass
        self._registered_classes.clear()
        self.pies.clear()

# ----------------------------------------------------------------------
# Registration
# ----------------------------------------------------------------------
pie_classes = (DMSB_OP_Pie_Operator, DMSB_OT_PieGesture)
def register():
    logger.info("DM > ACTION PIE > Model Actions Pie Menu Register")
    for cls in pie_classes:
        bpy.utils.register_class(cls)

def unregister():
    logger.info("DM > ACTION PIE > Model Actions Pie Menu Unregister")
    for cls in reversed(pie_classes):
        try:
            bpy.utils.unregister_class(cls)
        except Exception:
            pass
