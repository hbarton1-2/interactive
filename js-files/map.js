import { palette } from "./palette.js";
import { MODES } from "./modes.js";

export async function createMap(selector, czGeo, infobyId) {                       
    // Map background
    const width = 1000;
    const height = 800;
    const svg = d3
        .select("#map")
        .append("svg")
        .attr("viewBox", [0, 0, width, height])
        .attr("width", width)
        .attr("height", height);

    const us = await d3.json("https://cdn.jsdelivr.net/npm/us-atlas@3/states-10m.json");
    const states = topojson.feature(us, us.objects.states);
    const projection = d3.geoAlbersUsa().fitSize([width, height], states);
    const path = d3.geoPath().projection(projection);

    let byId = new Map();
    let currentMode = "origin";
    let selectedId = null;

    // Tooltip div 
    const tooltip = d3.select("#map")
        .append("div")
        .style("position", "absolute")
        .style("visibility", "hidden")
        .style("background", "#fff")
        .style("border", "1px solid #ccc")
        .style("padding", "6px 10px")
        .style("pointer-events", "none");

    const paths = svg.append("g")
        .selectAll("path")
        .data(czGeo.features)
        .join("path")
        .attr("d", path)
        .attr("fill", "#ddd")
        .attr("stroke", "#fff")
    
    svg.append("path")
        .datum(topojson.mesh(us, us.objects.states, (a, b) => a !== b))
        .attr("fill", "none")
        .attr("stroke", "white")
        //.attr("stroke-linejoin", "round")
        .attr("pointer-events", "none")
        .attr("stroke-width", 0.2)
        .attr("d", path);   
    
    paths
        .on("mouseover", function (event, d) {
            const id = +d.properties.cz;
            const info = infobyId.get(id);
            const r = byId.get(id);
            const label = currentMode === "Origin"
                ? "Chance of living here"
                : "Chance of being from here";

            d3.select(this).raise().attr("stroke", "#000").attr("stroke-width", 2.5);
            tooltip
                .style("visibility", "visible")
                .html(`<strong>${info.cz_name}</strong>, ${info.state}<br/>` +
                    (selectedId === null ? "Select a commuting zone to see results"
                    : r ? `${label}: ${(r.prob * 100).toFixed(1)}%<br>People: ${Math.round(r.n).toLocaleString()}`
                        : "No observed flow for this selection"));
        })
        .on("mousemove", function (event) {
            tooltip
                .style("top", `${event.pageY - 35}px`)
                .style("left", `${event.pageX + 20}px`);
        })
        .on("mouseleave", function() {
            d3.select(this).attr("stroke", baseStroke).attr("stroke-width", baseWidth);
            tooltip.style("visibility", "hidden");
        });

    let hoverCb = () => {};
    const baseStroke = d => +d.properties.cz === selectedId ? "#000" : "#fff";
    const baseWidth  = d => +d.properties.cz === selectedId ? 1.5 : 0.2;

    paths
        .on("mouseenter.link", (e,d) => hoverCb(+d.properties.cz))
        .on("mouseleave.link", () => hoverCb(null));

    function highlight(id) {
        paths.filter(d => +d.properties.cz === id)
            .interrupt().raise()
            .attr("stroke", "#000").attr("stroke-width", 2.5);
        }

    function unhighlight() {
        paths.attr("stroke", baseStroke).attr("stroke-width", baseWidth);
        }

    function update(selected, rows, mode, maxProb) {
        byId = new Map(rows.map(r => [r.id, r]));
        currentMode = mode;
        selectedId = selected;
        const color = d3.scaleSequentialSqrt(d3.interpolateRgbBasis(palette.ramp))
            .domain([0, maxProb]);
        const geoIds = new Set(czGeo.features.map(f => +f.properties.cz));

        paths.transition()
            .duration(400)
            .attr("fill", d => {
                const id = +d.properties.cz
                if (id === selected) return palette.selected;
                const r = byId.get(+d.properties.cz);
                return r ? color(r.prob) : palette.nodata;
            })
            .attr("stroke", baseStroke)
            .attr("stroke-width", baseWidth);
    }
    function reset() { byId = new Map(); selectedId = null; paths.attr("fill", "#ddd").attr("stroke", "#fff").attr("stroke-width", 0.2); }
    return {update, reset, paths, highlight, unhighlight, onHover: fn => { hoverCb = fn; } };
}