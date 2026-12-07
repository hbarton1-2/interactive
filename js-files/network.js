import { palette } from "./palette.js";
import { MODES } from "./modes.js";

export function createNetwork(selector, nodes, layoutLinks, infobyId) {
    const width = 850;
    const height = 700;
    const svg = d3.select(selector)
        .append("svg")
        .attr("viewBox", [0, 0, width, height]);
    
    const r = d3.scaleSqrt().domain([0, d3.max(nodes, d => d.pop)]).range([1.5, 12]);

    // create simulation forces
    const sim = d3.forceSimulation(nodes)
        .force("link", d3.forceLink(layoutLinks).id(d => d.id).strength(0.2))
        .force("charge", d3.forceManyBody().strength(-10))
        .force("center", d3.forceCenter(width/2, height/2))
        .force("collide", d3.forceCollide(d => r(d.pop) + 1))
        .stop();

    for (let i = 0; i < 300; i++) {
        sim.tick();
          for (const d of nodes) {
            const m = r(d.pop) + 12;                         
            d.x = Math.max(m, Math.min(width - m, d.x));
            d.y = Math.max(m, Math.min(height - m, d.y));
        }
    }

    const baseLayer = svg.append("g").attr("pointer-events", "none");
    const wBase = d3.scaleSqrt().domain([0, d3.max(layoutLinks, d => d.n)]).range([0.3, 2.5]);

    const baseEdges = baseLayer.selectAll("line").data(layoutLinks).join("line")
        .attr("x1", d => d.source.x).attr("y1", d => d.source.y)
        .attr("x2", d => d.target.x).attr("y2", d => d.target.y)
        .attr("stroke", "#999")
        .attr("stroke-opacity", 0.25)
        .attr("stroke-width", d => wBase(d.n));
    
    const tooltip = d3.select("#network")
        .append("div")
        .attr("class", "tooltip")
        .style("position", "absolute")
        .style("visibility", "hidden")
        .style("background", "#fff")
        .style("border", "1px solid #ccc")
        .style("padding", "6px 10px")
        .style("pointer-events", "none");

    let byId = new Map();   
    let currentMode = "origin";
    let selectedId = null;

    const edgeLayer = svg.append("g").attr("pointer-events", "none");

    const circles = svg.append("g")
        .selectAll("circle")
        .data(nodes)
        .join("circle")
        .attr("cx", d => d.x)
        .attr("cy", d => d.y)
        .attr("r", d => r(d.pop))
        .attr("fill", palette.nodataNetwork).attr("opacity", 0.8)
        .on("mouseenter", function (event, d) {
            d3.select(this).interrupt().attr("stroke", "#000");
            tooltip
                .style("visibility", "visible")
        })
        .on("mousemove", function (event, d) {
            const box = document.querySelector("#network").getBoundingClientRect();
            const info = infobyId.get(d.id);
            const row = byId.get(d.id);
            const name = info ? `${info.cz_name}, ${info.state}` : `CZ ${d.id}`;

            const body = selectedId === null
                ? `People in sample: ${Math.round(d.pop).toLocaleString()}`
                : row
                    ? `${MODES[currentMode].mapLabel}: ${(row.prob * 100).toFixed(1)}%`
                    : (d.id === selectedId ? "Selected" : "Not in the top results");

            tooltip
                .html(`<strong>${name},</strong><br/>${body}`)
                .style("left", (event.clientX - box.left - 12) + "px")
                .style("top",  (event.clientY - box.top  + 18) + "px");
        })
        .on("mouseleave", function(event, d) {
            d3.select(this).attr("stroke", d.id === selectedId ? "#000" : null)
            tooltip.style("visibility", "hidden");
        });
    
    let hoverCb = () => {};
    const nodeOpacity = d => selectedId === null ? 0.8
                        : d.id === selectedId || byId.has(d.id) ? 1 : 0.12;
    const nodeStroke  = d => d.id === selectedId ? "#000" : null;
    const nodeStrokeW = d => d.id === selectedId ? 2 : null;

    circles
        .on("mouseenter.link", (e, d) => hoverCb(d.id))
        .on("mouseleave.link", () => hoverCb(null));

    function highlight(id) {
        circles.filter(d => d.id === id)
            .interrupt().raise()
            .attr("opacity", 1).attr("stroke", "#000").attr("stroke-width", 2.5);
        }

    function unhighlight() {
        circles
            .attr("stroke", nodeStroke).attr("stroke-width", nodeStrokeW);
        }
    
    function reset() {
        byId = new Map(); 
        selectedId = null;
        baseEdges.transition().duration(400).attr("stroke-opacity", 0.25);
        circles.attr("fill", "#bbb").attr("opacity", 0.8).attr("stroke", null);
        edgeLayer.selectAll("*").remove();
    }

    function update(selected, rows, mode, maxProb) {
        byId = new Map(rows.map(r => [r.id, r]));
        currentMode = mode;
        selectedId = selected;
        baseEdges.transition().duration(400).attr("stroke-opacity", 0.07);

        const top = new Map(rows.map(d => [d.id, d]));
        const leavers = rows.filter(r => r.id !== selected)
        const color = d3.scaleSequentialSqrt(d3.interpolateRgbBasis(palette.ramp))
            .domain([0, maxProb]);

        circles.transition()
            .duration(400)
            .attr("opactity", nodeOpacity)            
            .attr("fill", d => d.id === selected ? palette.selected 
                : top.has(d.id) ? color(top.get(d.id).prob) : palette.nodataNetwork)
            .attr("stroke", nodeStroke)
            .attr("stroke-width", nodeStrokeW);

        const s = infobyId.get(selected);
        edgeLayer.selectAll("line")
            .data(rows.filter(d => infobyId.has(d.id)), d => d.id)
            .join("line")
            .attr("class", "flow")
            .attr("x1", d => mode === "origin" ? s.x : infobyId.get(d.id).x)
            .attr("y1", d => mode === "origin" ? s.y : infobyId.get(d.id).y)
            .attr("x2", d => mode === "origin" ? infobyId.get(d.id).x : s.x)
            .attr("y2", d => mode === "origin" ? infobyId.get(d.id).y : s.y)
            .attr("stroke", "#000").attr("stroke-opacity", 0.5)
            .attr("stroke-width", d => 1 + 6 * d.prob); 
    
    }

    return {update, reset, highlight, unhighlight, onHover: fn => { hoverCb = fn; }};

}