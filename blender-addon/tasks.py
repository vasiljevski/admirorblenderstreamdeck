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

"""
Phase tasks are used to track progress and store variables 
for condition checks.
Phases proceed linearly:
    - register
    - init_page_checks
    - connect, open_page
    - log_buttons
    - page_ready
    - sleep

The state can be STARTING, RUNNING, or FINISHED.
"""

import sys
import logging
logger = logging.getLogger("DeckMania")


def register_check():
    modules_loaded = True
    for module_name in task["register"]["data"]:
        logger.info(f"DM > TASKS > REGISTER CHECK > Module: {module_name}")
        if not module_name in sys.modules.keys():
            modules_loaded = False  # A single False changes everything
    return modules_loaded


def set_active_task(task_name=False):
    global task_active
    logger.info(f'DM > TASKS > SET ACTIVE TASK > Task: "{task_name}"')
    if task_name:
        task_active = task[task_name]
        task_active["state"] = "STARTING"


def get_active_task():
    return task_active


def set_task_state(state):
    """
    Changes the state for the active task.
    If it is FINISHED, it automatically transitions to the next task.
    """
    global task_active
    task_active["state"] = state
    if state == "FINISHED":
        set_active_task(task_active["next"])
    return get_active_task()


task = dict()

task["register"] = dict()
task["register"]["name"] = "register"
task["register"]["state"] = None
task["register"]["next"] = "connect"
task["register"]["data"] = [
    "deckmania_streamdeck_blender.preferences",
    "deckmania_streamdeck_blender.controller",
    "deckmania_streamdeck_blender.tasks",
    "deckmania_streamdeck_blender.view_blender",
    "deckmania_streamdeck_blender.view_streamdeck",
    "deckmania_streamdeck_blender.model_pages",
    "deckmania_streamdeck_blender.model_actions",
    "deckmania_streamdeck_blender.model_actions_script",
    "deckmania_streamdeck_blender.model_actions_tool",
    "deckmania_streamdeck_blender.model_actions_dial",
    "deckmania_streamdeck_blender.model_actions_switch",
    "deckmania_streamdeck_blender.model_actions_dialog",
    "deckmania_streamdeck_blender.model_actions_pie",
]

task["connect"] = dict()
task["connect"]["name"] = "connect"
task["connect"]["state"] = None
task["connect"]["next"] = "init_page_checks"
task["connect"]["data"] = {}

task["init_page_checks"] = dict()
task["init_page_checks"]["name"] = "init_page_checks"
task["init_page_checks"]["state"] = None
task["init_page_checks"]["next"] = "open_page"
task["init_page_checks"]["data"] = {}

task["open_page"] = dict()
task["open_page"]["name"] = "open_page"
task["open_page"]["state"] = None
task["open_page"]["next"] = "log_buttons"
task["open_page"]["data"] = {}

task["log_buttons"] = dict()
task["log_buttons"]["name"] = "log_buttons"
task["log_buttons"]["state"] = None
task["log_buttons"]["next"] = "page_ready"
task["log_buttons"]["data"] = {}

task["page_ready"] = dict()
task["page_ready"]["name"] = "page_ready"
task["page_ready"]["state"] = None
task["page_ready"]["next"] = "sleep"
task["page_ready"]["data"] = {}

task["sleep"] = dict()
task["sleep"]["name"] = "sleep"
task["sleep"]["state"] = None
task["sleep"]["next"] = "open_page"
task["sleep"]["data"] = {}

task["reconnect"] = dict()
task["reconnect"]["name"] = "reconnect"
task["reconnect"]["state"] = None
task["reconnect"]["next"] = "connect"
task["reconnect"]["data"] = {}

task_active = task["register"]


def register():
    logger.info("DM > TASKS > Tasks Register")


def unregister():
    logger.info("DM > TASKS > Tasks Unregister")
