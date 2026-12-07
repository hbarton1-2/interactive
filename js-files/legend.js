import { palette } from "./palette.js";

export function createLegend(selector) {
    const w = 220, h = 10, m = { top: 18, right: 10, bottom: 34, left: 10 };
    const gid = "legend-gradient";

    const svg = d3.select(selector).append("svg")
        .attr("viewBox", [0, 0, w + m.left + m.right, h + m.top + m.bottom])
        .attr("width", w + m.left + m.right)
        .style("max-width", "100%");

    const defs = svg.append("defs");
    const grad = defs.append("linearGradient").attr("id", gid);
        grad.selectAll("stop").data(d3.range(0, 1.001, 0.1)).join("stop")
            .attr("offset", t => t)
            .attr("stop-color", t => d3.interpolateRgbBasis(palette.ramp)(t));

    const title = svg.append("text").attr("x", m.left).attr("y", 11)
        .attr("font-size", 11).attr("font-weight", 600).attr("fill", "currentColor");

    svg.append("rect").attr("x", m.left).attr("y", m.top)
        .attr("width", w).attr("height", h).attr("fill", `url(#${gid})`);

    const axis = svg.append("g").attr("transform", `translate(${m.left + 1},${m.top + h})`)
        .attr("font-size", 10);

    const keys = svg.append("g").attr("transform", `translate(${m.left},${m.top + h + 24})`);
        [[palette.selected, "Selected"], [palette.nodata, "No observed flow"]].forEach(([c, label], i) => {
            const g = keys.append("g").attr("transform", `translate(${i * 80},0)`);
            g.append("rect").attr("width", 10).attr("height", 10).attr("fill", c).attr("stroke", "#0003");
            g.append("text").attr("x", 14).attr("y", 9).attr("font-size", 10)
            .attr("fill", "currentColor").text(label);
        });
    
    function update(maxProb, label) {
        // same square-root spacing as scaleSequentialSqrt, so ticks sit under the right colors
        const x = d3.scaleSqrt().domain([0, maxProb]).range([0, w]);
        const fmt = maxProb < 0.1 ? d3.format(".1%") : d3.format(".0%");

        axis.call(d3.axisBottom(x).ticks(4).tickFormat(fmt).tickSize(4))
        .call(g => g.select(".domain").remove());
        title.text(label);
        svg.style("display", null);
    }

    function hide() { svg.style("display", "none"); }
    hide();
    return { update, hide };
    }