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

import logging
logger = logging.getLogger("DeckMania")
from .model_actions import Action


class ActionSwitch(Action):

    def __init__(self, button_payload):
        super().__init__(button_payload)
        self.stateScript = button_payload["settings"].get("stateScript")
        self.stateVar = button_payload["settings"].get("stateVar")
        self.value = None
        self.checkScript = self.make_check_script()

    def execute(self, data):
        """
        Constructs the script to be executed upon button press.
        """
        if "script" in data.keys():
            payload = self.attributes_payload()
            payload["script"] = data["script"]
            payload["redraw"] = True
            return payload
        else:
            logger.warning(
                f"DM > ACTION SWITCH > Action Switch data incomplete: {data}"
            )
            return None

    def make_check_script(self):
        if self.stateScript or self.stateVar:
            script = (
                f"{self.stateScript}\n"
                f"data = dict()\n"
                f"data['id'] = '{self.id}'\n"
                f"data['value'] = {self.stateVar}\n"
                f"send_to_controller('switch',data)\n"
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
            payload["value"] = 1 if data["value"] == True else 0
            output = {"event": "update_switch", "data": payload}
        self.value = data["value"]
        return output


def register():
    logger.info("DM > ACTION SWITCH > Model Actions Switch Register")


def unregister():
    logger.info("DM > ACTION SWITCH > Model Actions Switch Unregister")
