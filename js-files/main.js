import {init, getFlows, getNodes, getLayoutLinks} from "./data.js";
import {createMap} from "./map.js";
import {createNetwork} from "./network.js";
import { createLegend } from "./legend.js";
import { MODES } from "./modes.js";

const legend = createLegend("#legend");
const ALL_RACES = ["Asian", "Black", "Hispanic", "Other", "White"];
const ALL_INCOMES = ["1", "2", "3", "4", "5"];                    
const state = {mode: "origin", cz:null, races: ALL_RACES, incomes: ALL_INCOMES, topN: 11}
const czGeo = await d3.json("/data/czs.geojson"); 

// Initiate data and graphs
await init();
const nodes = await getNodes();   
const links = await getLayoutLinks(); 
const infobyId = new Map(nodes.map(d => [d.id, d]));
const map = await createMap("#map", czGeo, infobyId);
const network = createNetwork("#network", nodes, links);

// List of states for dropdown
const stateList = [... new Set(nodes.map(d => d.state))].sort();

// Choose your adventure selection
d3.selectAll(".choice").on("click", function () {
  state.mode = this.dataset.mode;
  state.cz = null;                       
  d3.select("#selection-title").text(MODES[state.mode].title);
  d3.select("#intro").attr("hidden", true);
  d3.select("#control-panel").attr("hidden", null);
  d3.select("#network-title").attr("hidden", null);
  d3.select("#network-caption").attr("hidden", null);
  map.reset(); network.reset();
});

d3.select("#restart").on("click", () => {
  d3.select("#control-panel").attr("hidden", true);
  d3.select("#intro").attr("hidden", null);
  map.reset(); network.reset(), legend.hide();
});

// Control panel dropdowns
// const modeDropdown = d3.select("#mode-select")
//     .selectAll("option")
//     .data(["Origin", "Destination"])
//     .join("option")
//     .attr("value", d => d)
//     .text(d => d)

// start with blank/all states?
const stateDropdown = d3.select("#state-select")
    .selectAll("option")
    .data(stateList)
    .join("option")
    .attr("value", d => d)
    .text(d => d);

function populateCZ(stateVal) {
    const list = nodes
        .filter(d => !stateVal || d.state === stateVal)
        .sort((a, b) => d3.ascending(a.cz_name, b.cz_name));
    
    d3.select("#cz-select")
        .selectAll("option")
        .data([{id: "", cz_name:"Select a commuting zone", state:"" }, ...list])
        .join("option")
        .attr("value", d => d.id)
        .text(d => d.id === "" ? d.cz_name : `${d.cz_name}, ${d.state}`);
}

d3.select("#state-select").on("change", function () { populateCZ(this.value); });
populateCZ("");

const raceDropdown = d3.select("#race-select")
    .selectAll("option")
    .data(["All", ...ALL_RACES])
    .join("option")
    .attr("value", d => d)
    .text(d => d);

const INCOME_LABELS = {
  1: "Bottom 20% (0-20th percentile)",
  2: "20th-40th percentile",
  3: "40th-60th percentile",
  4: "60th-80th percentile",
  5: "Top 20% (80th-100th percentile)",
};

const incDropdown = d3.select("#income-select")
    .selectAll("option")
    .data(["All", ...ALL_INCOMES])
    .join("option")
    .attr("value", d => d)
    .text(d => d === "All" ? "All incomes" : (INCOME_LABELS[d] ?? d));

// Helper for selection that maps to an array or ALL_* constant
function getSingleOrAllArray(selector, fallbackArray) {
  const val = d3.select(selector).property("value");
  return val === "All" ? fallbackArray : [val];
}

function setHeadline() {
  const el = d3.select("#headline");
  if (state.cz === null) return el.text("");
  const info = infobyId.get(state.cz);
  const name = info ? info.cz_name : state.cz;
  el.text(MODES[state.mode].headline(name));
}

// Update origin/race/income parameters for graphs
async function update() {
    if (!state.cz) return;
    const snapshot = {...state};
    const rows = await getFlows(snapshot);
    const leavers = rows.filter(r => r.id !== state.cz);
    const maxProb = d3.max(leavers, r => r.prob) || 1;
    
    // ignore stale results if the user changed something while the query ran
    if (snapshot.cz !== state.cz || snapshot.mode !== state.mode) return;
    
    setHeadline()

    map.update(state.cz, rows, state.mode, maxProb);
    network.update(state.cz, rows.slice(0, state.topN), state.mode, maxProb);
    legend.update(maxProb, MODES[state.mode].mapLabel);
}

// Changing instructional text depending on mode
// const headers = {
//     Origin: "Select the commuting zone you lived in at 16",
//     Destination: "Select the commuting zone you currently live in (or lived in at 26)"
// };

// d3.select("#mode-select").on("change", function () {
//     const selectedMode = d3.select(this).property("value");

//     const displayHeader = headers[selectedMode] || "Select the commuting zone you lived in at 16";

//     d3.select("#selection-title").text(displayHeader);
// });

// Trigger update with submit button
d3.select("#submit-btn").on("click", () => {
    const czVal = d3.select("#cz-select").property("value");
    
    Object.assign(state, {
        //mode: d3.select("#mode-select").property("value"),
        cz: czVal === "" ? null : Number(czVal),
        races: getSingleOrAllArray("#race-select", ALL_RACES),
        incomes: getSingleOrAllArray("#income-select", ALL_INCOMES),
        topN: 11

    });

      update();
});
    
    
    
    
    
  