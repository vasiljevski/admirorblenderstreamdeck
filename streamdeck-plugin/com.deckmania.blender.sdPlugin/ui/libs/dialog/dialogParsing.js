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


function guiDialog_dialogFromConfigData(wrap, config_data){

    if(debug){console.log('DIALOG from Config Data: ', wrap, config_data);}
    for (const [conf_k, conf_v] of Object.entries(config_data)) {

        let payload = {};

        // The first item must always be a standard master box.
        if (wrap.id==="dia_wrap_items"){
            payload = {
                "operator":"ADD",
                "action_target":wrap,
                "action":"append",
                "id":"master",
                "type":"box",
                "params":{
                    "group":"False",
                    "border":"False",
                    "flow":"rows",
                    "condition":""
                }
            }
        }else{
            payload = {
                "operator":"ADD",
                "action_target":wrap,
                "action":"append",
                "id":conf_k,
                "type":conf_v["type"],
                "params":conf_v["params"]
            }
        }

        let newItem = guiDialog_operators(payload);
        if(conf_v.hasOwnProperty("children")){
            for (let key in conf_v["children"]) {
                if(debug){console.log("DIALOG from Config Data: FOUND CHILD > ", key);};
                let child = {}
                child[key]=conf_v["children"][key];
                guiDialog_dialogFromConfigData(newItem, child);
            };
        }

    }

}

function guiDialog_loadSettings(wrap, config_data){

    if(debug){console.log('DIALOG LOAD SETTINGS: ', wrap, config_data);}
    let config_parsed;
    if (config_data){
        config_parsed = JSON.parse(config_data);
    }
    if (!config_parsed){
        let payload = ""
        payload = {
            "operator":"ADD",
            "action_target":wrap,
            "action":"append",
            "id":"master",
            "type":"box",
            "params":{
                "group":"False",
                "border":"False",
                "flow":"rows",
                "condition":""
            }
        }
        let newItem = guiDialog_operators(payload);
    }else{
        guiDialog_dialogFromConfigData(wrap, config_parsed);
    }
    payload = {
        "operator":"MAKE_PLACEHOLDERS",
        "save":false
    }
    guiDialog_operators(payload);
}


function guiDialog_configFromPayload (item, config_data) {
    let item_id = item.id;
    
    config_data[item_id] = {};
    config_data[item_id]["type"] = document.getElementById(item_id + "_type").value;
    config_data[item_id]["params"] = JSON.parse(document.getElementById(item_id + "_params").value);
    
    if (["box", "split"].includes(config_data[item_id]["type"])) {
        config_data[item_id]["children"] = {};
        
        Array.from(item.children).forEach(child => {
            if (child.classList.contains("item")) {
                guiDialog_configFromPayload(child, config_data[item_id]["children"]);
            }
        });
        
        if (config_data[item_id]["type"] === "split") {
            // Uklanjanje nepostojećeg prvog deteta
            delete config_data[item_id]["children"][item_id];
        }
    }
    
    return config_data;
}


function guiDialog_saveSettings(){
    let config_data = {};
    config_data = guiDialog_configFromPayload(document.getElementById("master"), config_data);
    const textarea = querySelectorAllShadows('textarea', document.getElementById("config") )[0];
    textarea.value = JSON.stringify(config_data);
    if(debug)console.log('DIALOG SAVE SETTINGS: ', textarea.value);
    textarea.dispatchEvent(new Event('input'));
}


function guiDialog_validateRoot(config_data) {
    const ALLOWED_TYPES = ["box", "split", "lbl", "btn", "cbx", "radio", "prop", "separator"];
    if (typeof config_data !== 'object' || config_data === null) {
        console.error("[ROOT VALIDATION FAILURE] Expected an object.");
        return false;
    }
    const rootId = Object.keys(config_data)[0];
    if (!rootId) {
        console.error("[ROOT VALIDATION FAILURE] Configuration object is empty.");
        return false;
    }
    const rootItem = config_data[rootId];
    if (typeof rootItem !== 'object' || rootItem === null) {
        console.error(`[ROOT VALIDATION FAILURE] ID: ${rootId}. Value must be an object.`);
        return false;
    }
    if (!rootItem.hasOwnProperty('type')) {
        console.error(`[ROOT VALIDATION FAILURE] ID: ${rootId}. Missing mandatory key 'type'.`);
        return false;
    }
    if (!ALLOWED_TYPES.includes(rootItem.type)) {
        console.error(`[ROOT VALIDATION FAILURE] ID: ${rootId}. Type '${rootItem.type}' is not allowed.`);
        return false;
    }
    if (!rootItem.hasOwnProperty('params')) {
        console.error(`[ROOT VALIDATION FAILURE] ID: ${rootId}. Missing mandatory key 'params'.`);
        return false;
    }
    if (typeof rootItem.params !== 'object' || rootItem.params === null) {
        console.error(`[ROOT VALIDATION FAILURE] ID: ${rootId}. 'params' must be an object.`);
        return false;
    }
    return true;
}