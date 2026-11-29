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

import bpy  # Mora da bude zbog provere stanja alata check_change()
import logging
logger = logging.getLogger("DeckMania")
from .model_actions import Action

active_tools = None


def active_tools_reset():
    global active_tools
    active_tools = None


def tools_check(buttons):
    """
    Checks the current and previous states across possible editors.
    Active Tools starts with None, indicating that no comparison has been made yet.
    """
    if not buttons:
        return None
    global active_tools
    tmp_active_tools = []
    for button in buttons:
        type = button.type
        if type == "com.deckmania.blender.tool":
            if button.check_change():
                tmp_active_tools.append(button.id)
    if active_tools != tmp_active_tools:
        active_tools = tmp_active_tools
        return {"event": "update_tool", "data": active_tools}
    else:
        return None


class ActionTool(Action):

    def __init__(self, button_payload):
        super().__init__(button_payload)
        self.if_condition = button_payload["settings"].get("if_condition")

    def execute(self, data):
        """
        Constructs the script to be executed upon button press.
        """
        if "script" in data.keys():
            script = data["script"] + "\n"
            script += "send_to_controller('tool', {})"
            payload = self.attributes_payload()
            payload["script"] = script
            payload["redraw"] = True
            return payload
        else:
            logger.warning(f"DM > ACTION TOOL > Action Tool data incomplete: {data}")
            return None

    def check_change(self):
        state = False
        try:
            if_condition = self.if_condition
            if_condition = if_condition.replace('"', '"').replace("'", '"')
            state = eval(if_condition)
        except Exception as e:
            logger.error(
                f"DM > ACTION TOOL > Action Tool Check Error for {self.id}, {self.coords}: {e}"
            )
            return None
        return state


def register():
    logger.info("DM > ACTION TOOL > Model Actions Tool Register")


def unregister():
    logger.info("DM > ACTION TOOL > Model Actions Tool Unregister")
