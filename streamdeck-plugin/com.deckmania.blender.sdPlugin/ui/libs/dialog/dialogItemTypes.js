/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 *
 * DeckMania - Stream Deck integration for Blender
 * Copyright (C) 2024-2026 Igor Kekeljevic, Nikola Vasiljevski
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see <https://www.gnu.org/licenses/>.
 */

guiDialog_item_types = {
    "box":{
        "name":"Frame",
        "params":{
            "group":{"name":"Group Elements", "type":"checkbox", "default": "False", "options":{}, "tooltip":"Join buttons in group"},
            "border":{"name":"Border", "type":"checkbox", "default": "False", "options":{}, "tooltip":"Enable border"},
            "flow":{"name":"Elements Flow", "type":"radio", "default": "cols", "options":{"rows":"Vertical", "cols":"Horizontal"}, "tooltip":"Flow of content elements"},
            "condition":{"name":"Condition", "type":"textfield", "default": "", "options":{}, "tooltip":"BPY condition resulting True"}
        }
    },
    "split":{
        "name":"Split",
        "params":{
            "factor":{"name":"Width", "type":"range", "default": "0.50", "options":{"min":"0.05", "max":"0.95", "step":"0.05"}, "tooltip":"Select split factor"}
        }
    },
    "lbl":{
        "name":"Label",
        "params":{
            "text":{"name":"Text", "type":"textfield", "placeholder": "Enter label name...", "default": "", "options":{}, "tooltip":""},
            "icon":{"name":"Icon", "type":"icon", "default": "NONE", "options":{}, "tooltip":""}
        }
    },
    "btn":{
        "name":"Button",
        "params":{
            "text":{"name":"Name", "type":"textfield", "placeholder": "Enter button name...", "default": "", "options":{}, "tooltip":""},
            "icon":{"name":"Icon", "type":"icon", "default": "NONE", "options":{}, "tooltip":""},
            "script":{"name":"Script", "type":"textarea", "default": "", "options":{}, "tooltip":"BPY script to be execute"}
        }
    },
    "cbx":{
        "name":"Checkbox",
        "params":{
            "text":{"name":"Name", "type":"textfield", "placeholder": "Enter checkbox name...", "default": "", "options":{}, "tooltip":""},
            "enabled":{"name":"Enabled", "type":"checkbox", "default": "False", "options":{}, "tooltip":"Enable at init"},
            "if_off_script":{"name":"If OFF Script", "type":"textarea", "default": "", "options":{}, "tooltip":"BPY script to be executed if checkbox is OFF"},
            "if_on_script":{"name":"If ON Script", "type":"textarea", "default": "", "options":{}, "tooltip":"BPY script to be executed if checkbox is ON"}
        }
    },
    "radio":{
        "name":"Radio",
        "params":{
            "text":{"name":"Name", "type":"textfield", "placeholder": "Enter radio button name...", "default": "", "options":{}, "tooltip":""},
            "enabled":{"name":"Enabled", "type":"checkbox", "default": "False", "options":{}, "tooltip":"Enable at init"},
            "script":{"name":"Script", "type":"textarea", "default": "", "options":{}, "tooltip":"BPY script to be executed if checkbox is ON"}
        }
    },
    "prop":{
        "name":"Property",
        "params":{
            
            "text":{"name":"Name", "type":"textfield", "placeholder": "Enter property name...", "default": "", "options":{}, "tooltip":""},
            "icon":{"name":"Icon", "type":"icon", "default": "NONE", "options":{}, "tooltip":""},
            "prop":{"name":"Property", "type":"textfield", "default": "", "options":{}, "tooltip":"Enter inline property"}
        }
    },
    "separator":{
        "name":"Separator",
        "params":{
        }
    }
}