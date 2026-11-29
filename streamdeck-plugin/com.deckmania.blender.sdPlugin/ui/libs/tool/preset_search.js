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



function initializePresetSearch(preset_element, presetSearch_element, presets) {
    const preset_shadowRoot = preset_element.shadowRoot;
    const preset_input = preset_shadowRoot.querySelector('input');
    
    const presetSearch_shadowRoot = presetSearch_element.shadowRoot;
    const presetSearch_searchElement = presetSearch_shadowRoot.querySelector('input');
    
    const presetSearch_results = document.createElement('div');
    presetSearch_results.classList.add("presetSearch_results");

    // CSS
    const presetSearch_computedStyle = window.getComputedStyle(presetSearch_searchElement);
    presetSearch_results.style.position = 'absolute';
    presetSearch_results.style.display = 'none';
    presetSearch_results.style.boxSizing = presetSearch_computedStyle.boxSizing;
    presetSearch_results.style.top = `${presetSearch_computedStyle.offsetTop}px`;
    presetSearch_results.style.left = `${presetSearch_computedStyle.offsetLeft}px`;
    presetSearch_results.style.width = presetSearch_computedStyle.width;
    presetSearch_results.style.color = presetSearch_computedStyle.color;
    presetSearch_results.style.padding = presetSearch_computedStyle.padding;
    presetSearch_results.style.background = presetSearch_computedStyle.background;

    // Add CSS styles to the shadow root
    const presetSearch_style = document.createElement('style');
    presetSearch_style.textContent = `
        .presetSearch_results{
            border:1px solid ${presetSearch_computedStyle.color};
            z-index: 1000;
            box-shadow: 2px 4px 4px rgba(0, 0, 0, 0.75);
        }

        a.presetSearch_item {
            text-decoration: none;
            line-height: 1em;
            color: ${presetSearch_computedStyle.color};
            background-color: ${presetSearch_computedStyle.background};
            padding: ${presetSearch_computedStyle.padding};
            display: block;
        }
        a.dropdown_highlite {
            border-left: 4px solid #73a1ff;
        }

        a.presetSearch_item:hover {
            background-color: #73a1ff;
        }
    `;
    presetSearch_shadowRoot.appendChild(presetSearch_style);

    let currentIndex = -1;  // Track the index of the highlighted item

    // Create preset search dropdown
    for (const group in presets) {
        if (presets.hasOwnProperty(group)) {
            let new_optgroup = document.createElement("div");
            new_optgroup.classList.add("presetSearch_group");
            new_optgroup.innerHTML = `<b>${group}</b><br/>`;
            presetSearch_results.appendChild(new_optgroup);

            presets[group].forEach((preset, index) => {
                let new_option = `<a href='#' class='presetSearch_item' data-tool='{"group":"${group}", "index":${index}}'>${group}: ${preset["name"]}</a>`;
                new_optgroup.innerHTML += new_option;
            });
        }
    }

    presetSearch_searchElement.insertAdjacentElement('afterend', presetSearch_results);

    // Functions
    function preset_exec(preset_index_string) {
        presetSearch_results.style.display = 'none'; // Hide results
        const preset_index = JSON.parse(preset_index_string);
        const preset = presets[preset_index["group"]][preset_index["index"]];
        preset_input.value = JSON.stringify(preset);
        const event = new Event('input', { bubbles: true, cancelable: true });
        preset_input.dispatchEvent(event);  // Dispatch the event
        // Reload editor
        setTimeout(() => {
            location.reload();;
        }, 200);
    }

    function updateHighlight() {
        const elements = Array.from(presetSearch_results.getElementsByTagName("a")).filter(el => el.style.display !== "none");
        elements.forEach((el, index) => {
            if (index === currentIndex) {
                el.classList.add("dropdown_highlite");
            } else {
                el.classList.remove("dropdown_highlite");
            }
        });
    }

    // Handle search input event
    let debounceTimeout;
    presetSearch_searchElement.addEventListener("input", () => {
        clearTimeout(debounceTimeout);
        debounceTimeout = setTimeout(() => {
            filterItems();
        }, 300);
    });

    function filterItems() {
        const elements = Array.from(presetSearch_results.getElementsByTagName("a"));
        const groups = Array.from(presetSearch_results.getElementsByTagName("div"));

        if (presetSearch_results.style.display !== 'block') {
            presetSearch_results.style.display = 'block';
        }

        if (presetSearch_searchElement.value.trim() === "") {
            elements.forEach(el => {
                el.style.display = "block";
                el.classList.remove("dropdown_highlite");
            });
            groups.forEach(group => {
                group.style.display = "block";
            });
            currentIndex = -1;  // Reset highlight when input is cleared
            updateHighlight();
        } else {
            const keywords = presetSearch_searchElement.value.toLowerCase().split(" ");
            const re = new RegExp('(' + keywords.join('|') + ')', 'g');
            let first_el = null;

            elements.forEach(el => {
                const value = el.textContent || el.innerText;
                const result = value.toLowerCase().match(re);
                const unique = new Set(result);
                el.style.display = "none";
                el.classList.remove("dropdown_highlite");
                if (unique.size === keywords.length) {
                    el.style.display = "block";
                    if (first_el == null) {
                        currentIndex = 0;
                        updateHighlight();
                        first_el = el;
                    }
                }
            });

            groups.forEach(group => {
                const visibleLinks = Array.from(group.getElementsByTagName('a')).filter(a => a.style.display !== "none");
                if (visibleLinks.length === 0) {
                    group.style.display = "none";
                } else {
                    group.style.display = "block";
                }
            });
        }
    }

    // Handle keyboard navigation
    presetSearch_searchElement.addEventListener("keydown", (event) => {
        const elements = Array.from(presetSearch_results.getElementsByTagName("a")).filter(el => el.style.display !== "none");
        
        switch (event.key) {
            case "ArrowDown":
                event.preventDefault();
                if (currentIndex < elements.length - 1) {
                    currentIndex++;
                }
                updateHighlight();
                break;

            case "ArrowUp":
                event.preventDefault();
                if (currentIndex > 0) {
                    currentIndex--;
                }
                updateHighlight();
                break;

            case "Enter":
                event.preventDefault();
                if (currentIndex >= 0 && elements[currentIndex]) {
                    preset_exec(elements[currentIndex].getAttribute('data-tool'));
                }
                break;

            case "Escape":
                presetSearch_results.style.display = 'none'; // Hide results    
                break;

            default:
                break;
        }
    });

    // Handle clicking on search results
    presetSearch_results.querySelectorAll('.presetSearch_item').forEach(item => {
        item.addEventListener('click', (event) => {
            preset_exec(event.target.getAttribute('data-tool'));
            event.preventDefault();
        });
    });

    // Handle click outside to close results
    presetSearch_searchElement.addEventListener('click', (event) => {
        presetSearch_results.style.display = 'block'; // Show results
        event.stopPropagation();
    });

    document.addEventListener('click', (event) => {
        if (!presetSearch_results.contains(event.target) && event.target !== presetSearch_searchElement) {
            presetSearch_results.style.display = 'none'; // Hide results
        }
    });
}

window.addEventListener('load', function() {
    setTimeout(() => {
        const area = document.querySelector("#area");
        const if_condition = document.querySelector('#if_condition');
        const script = document.querySelector('#script');
        const preset_element = document.querySelector('#preset');
        const presetSearch_element = document.querySelector('#preset_search');
        if (area, if_condition, script, preset_element, presetSearch_element){
            initializePresetSearch(preset_element, presetSearch_element, toolsList);
        }else{
            console.log("Some input is missing...");
        }
    }, 125);
});