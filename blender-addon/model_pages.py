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
import logging
logger = logging.getLogger("DeckMania")

def get_prefs():
    return bpy.context.preferences.addons[__package__].preferences

def get_page():
    """Checks the preferences to determine which profile page is needed."""
    logger.info("DM > PAGES > GET PAGE")
    prefs = get_prefs()
    
    if not prefs.pages:
        logger.warning(
            "DM > PAGES > GET PAGE > Pages definition is empty or not found."
        )
        return None

    active_obj = bpy.context.object
    obj_type = active_obj.type if active_obj else None
    obj_mode = active_obj.mode if active_obj else None
    workspace = bpy.context.workspace.name
    
    page = 0  # 0 is default

    # Iterates in order and applies the configuration (later criteria override previous ones).
    for p in prefs.pages:
        if p.type == "OBJECT":
            if not active_obj:
                continue
                
            match_type = (p.obj_type == "ANY" or p.obj_type == obj_type)
            match_mode = (p.obj_mode == "ANY" or p.obj_mode == obj_mode)
            
            if match_type and match_mode:
                page = p.page - 1
                
        elif p.type == "WORKSPACE":
            if p.workspace_name == workspace:
                page = p.page - 1
                
        elif p.type == "CUSTOM":
            if p.custom_criteria:
                try:
                    # Passing bpy and context into eval so that expressions work.
                    eval_context = {"bpy": bpy, "context": bpy.context}
                    if eval(p.custom_criteria, eval_context):
                        page = p.page - 1
                except Exception as e:
                    logger.error(f"DM > PAGES > GET PAGE > Custom criteria error: {e}")

    return page


def register():
    logger.info("DM > PAGES > Model Pages Register")


def unregister():
    logger.info("DM > PAGES > Model Pages Unregister")
