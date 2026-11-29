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
from .model_actions import Action
from . import controller

dialog = None
dialog_toggles = dict()
dialog_radio = dict()


###############################################################
#
# DIALOG

"""
Operator invoked when clicking a button, checkbox, or radio button in a popup dialog.
- toggle: checkbox
- radio: must be grouped
"""


class DMSB_OP_Dialog_Button(bpy.types.Operator):
    bl_idname = "wm.dmsb_op_dialog_button"
    bl_label = "DMSB Dialog Button"
    bl_options = {"UNDO"}

    id: bpy.props.StringProperty(default="")
    type: bpy.props.StringProperty(default="")
    script: bpy.props.StringProperty(default="")

    def execute(self, context):
        global dialog_toggles, dialog_radio

        # Update toggles
        if self.type == "toggle":
            dialog_toggles[self.id] = not dialog_toggles[self.id]

        # Update toggles
        if self.type == "radio":
            id = self.id.split("@")
            for key in dialog_radio[id[0]]:
                dialog_radio[id[0]][key] = False
            dialog_radio[id[0]][id[1]] = True

        logger.info(f"DM > ACTION DIALOG > Operator exec: {self.script}")

        payload = dialog["payload"]

        payload["script"] = ""
        
        if dialog["close"]:
            payload["script"] += "bpy.context.window.screen = bpy.context.window.screen\n"
        
        payload["script"] += self.script
        payload["redraw"] = True

        controller.exec_queue.put(payload)

        return {"FINISHED"}


"""
Parsing the config and generate the dialog
"""


class DMSB_OP_Dialog(bpy.types.Operator):
    bl_idname = "wm.dmsb_op_dialog"
    bl_label = "DMSB Dialog"

    first_mouse_x : bpy.props.IntProperty(default = 0)
    first_mouse_y : bpy.props.IntProperty(default = 0)
    mouse_snap : bpy.props.BoolProperty(default = False)

    @classmethod
    def poll(cls, context):
        return True

    def modal(self, context, event):
        # ESC to close the dialog
        if event.type == 'ESC':
            return {'CANCELLED'}

        # Close running dialogs
        if not self.running:
            return {'CANCELLED'}

        return {'RUNNING_MODAL'}

    def execute(self, context):
        return {"FINISHED"}

    def draw_config_item(self, item, parent, parent_id, level, is_parent_split = False):
        """
        Iteration that builds UI elements.
        """

        global dialog_toggles, dialog_radio

        for k, v in item.items():

            if v["type"] == "box":
                show_box = True
                condition_str = v["params"].get("condition", "")
                if condition_str and condition_str.strip() != "":
                    try:
                        show_box = eval(condition_str)
                    except Exception as e:
                        logger.error(f"DM Error: Invalid box condition - {e}")
                        show_box = True

                if not show_box:
                    continue

            wrap = parent

            if v["type"] == "box":
                # Fix for split
                if is_parent_split:
                    parent = parent.column()
                if v["params"]["border"] == "True":
                    parent = parent.box()
                if v["params"]["flow"] == "rows":
                    wrap = parent.grid_flow(columns=1, align=eval(v["params"]["group"]))
                if v["params"]["flow"] == "cols":
                    wrap = parent.grid_flow(
                        columns=len(v["children"]),
                        align=eval(v["params"]["group"]),
                        even_columns=True,
                        even_rows=True,
                    )

            """
            For splits, it must prepare the split first,
            and in the subsequent iteration when processing boxes, it must check whether the parent_id is a split.
            """
            is_parent_split = False
            if v["type"] == "split":
                factor = float(v["params"]["factor"])
                wrap = parent.split(factor=factor)
                is_parent_split = True

            if v["type"] == "separator":
                parent.separator()

            if v["type"] == "lbl":
                config_icon = "NONE"
                if "icon" in v["params"].keys():
                    if v["params"]["icon"] != "":
                        config_icon = v["params"]["icon"]
                parent.label(text=v["params"]["text"], icon=config_icon)

            if v["type"] == "btn":
                config_text = ""
                if "text" in v["params"].keys():
                    config_text = v["params"]["text"]
                config_icon = "NONE"
                if "icon" in v["params"].keys():
                    if v["params"]["icon"] != "":
                        config_icon = v["params"]["icon"]
                op = parent.operator(
                    "wm.dmsb_op_dialog_button", text=config_text, icon=config_icon
                )
                op.type = "button"
                op.script = v["params"]["script"]

            if v["type"] == "prop":
                # 1. Extract Configuration Parameters (Text and Icon)
                config_text = v["params"].get("text", "")
                config_icon = v["params"].get("icon", "NONE")
                if config_icon == "":
                    config_icon = "NONE"
                prop_full = v["params"].get("prop", "") # Full property path (e.g., 'bpy.context.scene.frame_current')
                if not prop_full:
                    logger.warning("DM Warning: Property path is empty.")
                    continue
                # 2. Split Path into Context and Property Name
                prop_full_split = prop_full.rsplit('.', 1)
                if len(prop_full_split) == 2:
                    context_path = prop_full_split[0]
                    prop = prop_full_split[1]
                    try:
                        context = eval(context_path)
                        parent.prop(context, prop, text=config_text, icon=config_icon)
                    except Exception as e:
                        logger.error(f"DM Error: Failed to evaluate property path '{prop_full}'. Exception: {e}")
                else:
                    logger.error(f"DM Error: Invalid property path format (must contain a dot): '{prop_full}'")

            if v["type"] == "cbx":
                run_script = False
                id = parent_id + k
                if not id in dialog_toggles.keys():
                    dialog_toggles[id] = False
                    if "enabled" in v["params"].keys():
                        dialog_toggles[id] = eval(v["params"]["enabled"])
                    if dialog_toggles[id]:
                        run_script = True
                op = parent.operator(
                    "wm.dmsb_op_dialog_button",
                    text=v["params"]["text"],
                    emboss=False,
                    icon="CHECKBOX_HLT" if dialog_toggles[id] else "CHECKBOX_DEHLT",
                )
                op.id = id
                op.type = "toggle"
                op.script = ""
                if dialog_toggles[id]:
                    if "if_on_script" in v["params"].keys():
                        op.script = v["params"]["if_on_script"]
                else:
                    if "if_off_script" in v["params"].keys():
                        op.script = v["params"]["if_off_script"]
                if run_script:
                    payload = dialog["payload"]
                    payload["script"] = op.script
                    payload["redraw"] = True
                    controller.exec_queue.put(payload)
                    run_script = False

            if v["type"] == "radio":
                if not parent_id in dialog_radio.keys():
                    dialog_radio[parent_id] = {}
                if not k in dialog_radio[parent_id].keys():
                    dialog_radio[parent_id][k] = eval(v["params"]["enabled"])
                id = parent_id + "@" + k
                op = parent.operator(
                    "wm.dmsb_op_dialog_button",
                    text=v["params"]["text"],
                    emboss=False,
                    icon=(
                        "RADIOBUT_ON" if dialog_radio[parent_id][k] else "RADIOBUT_OFF"
                    ),
                )
                op.id = id
                op.type = "radio"
                op.script = v["params"]["script"]

            if "children" in v.keys():
                for ck, cv in v["children"].items():
                    new_item = dict()
                    new_item[ck] = cv
                    self.draw_config_item(new_item, wrap, k, level + 1, is_parent_split)

    def draw(self, context):
        """
        Initiates interface rendering. Since the config has a parent/child hierarchy,
        iteration is used.
        """

        global dialog

        if not self.mouse_snap:
            self.mouse_snap = True
            context.window.cursor_warp(self.first_mouse_x, self.first_mouse_y)

        item = json.loads(dialog["config"])
        parent = self.layout
        parent_id = "layout"
        level = 0
        self.draw_config_item(item, parent, parent_id, level)

    def invoke(self, context, event):
        """Open dialog"""

        global dialog, dialog_toggles, dialog_radio

        # Reset
        dialog_toggles = dict()
        dialog_radio = dict()

        wm = context.window_manager

        conf_width = 600
        if dialog["width"] != "":
            conf_width = int(dialog["width"])

        if "area" in dialog.keys():
            self.area = dialog["area"]

        self.first_mouse_x = event.mouse_x
        self.first_mouse_y = event.mouse_y
        self.mouse_snap = False

        context.window.cursor_warp(int(self.first_mouse_x-conf_width/2), int(self.first_mouse_y + 40))

        # Open dialog
        if "config" in dialog.keys():
            if len(dialog["config"]) > 0 and dialog["config"] != {}:
                return wm.invoke_popup(self, width=conf_width)

        return {"FINISHED"}

    def __del__(self):
        """
        Window closing.
        If there are any scripts that execute when the window closes,
        they should be added here.
        """
        global dialog
        if dialog != None:
            if "post_script" in dialog.keys():
                if len(dialog["post_script"]) > 0:
                    payload = dialog["payload"]
                    payload["script"] = dialog["post_script"]
                    payload["undo"] = True
                    payload["redraw"] = True
                    controller.exec_queue.put(payload)


#
# DIALOG


class ActionDialog(Action):

    def __init__(self, button_payload):
        super().__init__(button_payload)
        self.value = None
        self.name = button_payload["settings"].get("name")
        self.propScript = button_payload["settings"].get("propScript")
        self.prop = button_payload["settings"].get("prop")
        self.checkScript = self.make_check_script()

    def execute(self, data):
        """Builds the script to execute when the button is pressed."""
        global dialog
        if "pre_script" in data.keys():
            dialog = data  # Store it in the global variable
            dialog["payload"] = (
                self.attributes_payload()
            )
            script = ""
            if data["pre_script"] != "":
                script += data["pre_script"] + "\n"
            script += f'bpy.ops.wm.dmsb_op_dialog("INVOKE_DEFAULT")\n'
            payload = self.attributes_payload()
            payload["script"] = script
            payload["undo"] = True
            payload["redraw"] = True
            return payload
        else:
            logger.warning(
                f"DM > ACTION DIALOG > Action Script data incomplete: {data}"
            )
            return None

    def make_check_script(self):
        if self.propScript or self.prop:
            script = (
                f"{self.propScript}\n"
                f"data = dict()\n"
                f"data['id'] = '{self.id}'\n"
                f"data['value'] = {self.prop}\n"
                f"send_to_controller('dialog',data)\n"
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
            output = {"event": "update_dialog", "data": payload}
        self.value = data["value"]
        return output

dialog_classes = (DMSB_OP_Dialog, DMSB_OP_Dialog_Button)


def register():
    """
    Uses two classes:
    - DMSB_OP_Dialog opens the dialog and parses the config into the interface.
    - DMSB_OP_Dialog_Button operator executes code on the interface buttons.
    This structure is required by Blender's dialog mechanism.
    """
    logger.info("DM > ACTION DIALOG > Model Actions Dialog Register")
    for cls in dialog_classes:
        bpy.utils.register_class(cls)


def unregister():
    logger.info("DM > ACTION DIALOG > Model Actions Dialog Unregister")
    for cls in reversed(dialog_classes):
        bpy.utils.unregister_class(cls)
