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


class ActionDial(Action):

    def __init__(self, button_payload):
        super().__init__(button_payload)
        self.checks = button_payload["settings"].get("checks")
        self.index = int(button_payload["settings"].get("index"))
        self.value = None
        self.checkScript = self.make_check_script()

    def execute(self, data):
        """
        Handles dial commands received from Stream Deck:
        - Scroll: Dial rotation; adds the value as an increment to the property.
        - onPress: Dial click; executes the assigned script if available.
        - onTouch: Updates the cached script with the new index.
        """
        if "event" in data.keys():
            payload = self.attributes_payload()
            payload["undo"] = True
            payload["redraw"] = False
            match data["event"]:
                case "scroll":
                    if "script" in data.keys():
                        payload["script"] = f"{data['script']}\n"
                        return payload
                    else:
                        logger.warning(
                            f"DM > ACTION DIAL > Action Dial data incomplete: {data}"
                        )
                case "onPress":
                    if "onPress" in data.keys():
                        if data["onPress"] != "":
                            payload["script"] = f"{data['onPress']}\n"
                            return payload
                    else:
                        logger.warning(
                            f"DM > ACTION DIAL > Action Dial data incomplete: {data}"
                        )
                case "onTouch":
                    if "index" in data.keys():
                        self.index = data["index"]
                        self.checkScript = self.make_check_script()
                    else:
                        logger.warning(
                            f"DM > ACTION DIAL > Action Dial data incomplete: {data}"
                        )
        return None

    def make_check_script(self):
        if self.checks[self.index]:
            check_data = self.checks[self.index]
            checkScript = check_data["check"]
            checkValue = check_data["checkValue"]
            if checkScript or checkValue:
                script = (
                    f"{checkScript}\n"
                    f"data = dict()\n"
                    f"data['id'] = '{self.id}'\n"
                    f"data['value'] = {checkValue}\n"
                    f"send_to_controller('dial',data)\n"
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
            payload["value"] = str(data["value"])
            output = {"event": "update_dial", "data": payload}
        self.value = data["value"]
        return output


def register():
    logger.info("DM > ACTION DIAL > Model Actions Dial Register")


def unregister():
    logger.info("DM > ACTION DIAL > Model Actions Dial Unregister")
