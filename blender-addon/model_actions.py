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


class Action:

    def __init__(self, button_payload):
        self.deviceId = button_payload.get("deviceId")
        self.id = button_payload.get("id")
        self.coords = button_payload.get("coords")
        self.type = button_payload.get("type")
        self.area = button_payload["settings"].get("area")
        self.undo = False
        self.redraw = False

    def attributes_print(self):
        output = ""
        output += f"------------ Print Action Data\n"
        for attribute, value in vars(self).items():
            output += f"{attribute}: {value}\n"
        print(output)

    def attributes_payload(self):
        payload = dict()
        for attribute, value in vars(self).items():
            payload[attribute] = value
        return payload
