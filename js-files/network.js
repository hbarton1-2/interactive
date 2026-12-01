import { palette } from "./palette.js";

export function createNetwork(selector, nodes, layoutLinks) {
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
        .style("position", "absolute")
        .style("visibility", "hidden")
        .style("background", "#fff")
        .style("border", "1px solid #ccc")
        .style("padding", "6px 10px")
        .style("pointer-events", "none");

    const edgeLayer = svg.append("g")

    const circles = svg.append("g")
        .selectAll("circle")
        .data(nodes)
        .join("circle")
        .attr("cx", d => d.x)
        .attr("cy", d => d.y)
        .attr("r", d => r(d.pop))
        .attr("fill", "#bbb").attr("opacity", 0.8)
        .on("mouseover", function (event, d) {
            d3.select(this).attr("stroke", "#000");
            tooltip
                .style("visibility", "visible")
                .html(`<strong>${d.cz_name},</strong><br/>${d.state}`)
        })
        .on("mousemove", function (event) {
            const tooltipWidth = tooltip.node().getBoundingClientRect().width;
            let leftPos = event.pageX + 20;
            if (leftPos + tooltipWidth  > window.innerWidth) {
                leftPos = event.pageX - tooltipWidth - 10;
            }

            tooltip
                .style("top", `${event.pageY - 35}px`)
                .style("left", `${leftPos}px`)
        })
        .on("mouseout", function() {
            d3.select(this).attr("stroke-width", 0);
            tooltip.style("visibility", "hidden");
        });
    
    //  circles.call(d3.drag()
    //     .on("start", dragstarted)
    //     .on("drag", dragged)
    //     .on("end", dragended));
    
    //     // Reheat the simulation when drag starts, and fix the subject position.
    // function dragstarted(event) {
    //     if (!event.active) sim.alphaTarget(0.3).restart();
    //     event.subject.fx = event.subject.x;
    //     event.subject.fy = event.subject.y;
    // }

    // // Update the subject (dragged node) position during drag.
    // function dragged(event) {
    //     event.subject.fx = event.x;
    //     event.subject.fy = event.y;
    // }

    // // Restore the target alpha so the simulation cools after dragging ends.
    // // Unfix the subject position now that it’s no longer being dragged.
    // function dragended(event) {
    //     if (!event.active) sim.alphaTarget(0);
    //     event.subject.fx = null;
    //     event.subject.fy = null;
    // }

    const byId = new Map(nodes.map(d => [d.id, d]));
    
    function reset() {
        baseEdges.transition().duration(400).attr("stroke-opacity", 0.25);
        circles.attr("fill", "#bbb").attr("opacity", 0.8).attr("stroke", null);
        edgeLayer.selectAll("*").remove();
    }

    function update(selected, rows, mode, maxProb) {
        baseEdges.transition().duration(400).attr("stroke-opacity", 0.03);

        const top = new Map(rows.map(d => [d.id, d]));
        const leavers = rows.filter(r => r.id !== selected)
        const color = d3.scaleSequentialSqrt(d3.interpolateRgbBasis(palette.ramp))
            .domain([0, maxProb]);

        circles.transition()
            .duration(400)
            .attr("opactity", d => d.id === selected || top.has(d.id) ? 1 : 0.1)            
            .attr("fill", d => d.id === selected ? palette.selected 
                : top.has(d.id) ? color(top.get(d.id).prob) : palette.nodata)
            .attr("stroke", d=> d.id === selected ? "#000" : null)
            .attr("stroke-width", 2);

        const s = byId.get(selected);
        edgeLayer.selectAll("line")
            .data(rows.filter(d => byId.has(d.id)), d => d.id)
            .join("line")
            .attr("x1", d => mode === "origin" ? s.x : byId.get(d.id).x)
            .attr("y1", d => mode === "origin" ? s.y : byId.get(d.id).y)
            .attr("x2", d => mode === "origin" ? byId.get(d.id).x : s.x)
            .attr("y2", d => mode === "origin" ? byId.get(d.id).y : s.y)
            .attr("stroke", "#000").attr("stroke-opacity", 0.5)
            .attr("stroke-width", d => 0.5 + 6 * d.prob); 
    
    }

    return {update, reset};

}