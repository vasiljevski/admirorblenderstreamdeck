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

bl_info = {
    "name": "DeckMania for Blender",
    "author": "Kekeljevic Igor, Vasiljevski Nikola",
    "version": (2, 0, 0, 1),
    "blender": (4, 3, 0),
    "location": "",
    "warning": "",
    "description": "Connect Blender with DeckMania Streamdeck Blender Plugin",
    "doc_url": "",
    "category": "System",
}

from . import preferences
from . import controller


def register():
    """
    Register the two main modules: Preferences and Controller.
    Controller then loads all the others.
    """
    preferences.register()
    controller.register()


def unregister():
    preferences.unregister()
    controller.unregister()


if __name__ == "__main__":
    register()
