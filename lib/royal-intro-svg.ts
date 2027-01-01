const SVG_NS = "http://www.w3.org/2000/svg";

function el(
  tag: string,
  attrs: Record<string, string | number> = {}
): SVGElement {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs)) {
    node.setAttribute(key, String(value));
  }
  return node;
}

function clearNode(node: Element) {
  while (node.firstChild) {
    node.removeChild(node.firstChild);
  }
}

function makeMiniTassel(x: number, y: number, scale = 1): SVGElement {
  const g = el("g", {
    transform: `translate(${x.toFixed(1)}, ${y.toFixed(1)}) scale(${scale})`,
  });
  g.appendChild(
    el("line", {
      x1: 0,
      y1: -1,
      x2: 0,
      y2: 3,
      stroke: "#8c5c19",
      "stroke-width": 1.3,
    })
  );
  g.appendChild(
    el("ellipse", { cx: 0, cy: 4, rx: 2.8, ry: 2, fill: "#d49f3a" })
  );
  g.appendChild(
    el("path", {
      d: "M -2.2 5.2 L -4.8 14 Q 0 15.8 4.8 14 L 2.2 5.2 Z",
      fill: "url(#rlIntroTasselGrad)",
    })
  );
  for (let i = -2; i <= 2; i++) {
    g.appendChild(
      el("line", {
        x1: (i * 0.8).toFixed(1),
        y1: "6",
        x2: (i * 1.8).toFixed(1),
        y2: "14.2",
        stroke: i % 2 === 0 ? "#6f430b" : "#f7dc92",
        "stroke-width": "0.55",
        opacity: "0.72",
      })
    );
  }
  return g;
}

function buildValance(g: SVGGElement) {
  clearNode(g);
  const xStart = 258;
  const xEnd = 942;
  const topY = 76;
  const pleats = 16;
  const pw = (xEnd - xStart) / pleats;
  const trimPts: Array<{ x0: number; xm: number; x1: number; dip: number }> = [];

  for (let i = 0; i < pleats; i++) {
    const x0 = xStart + i * pw;
    const x1 = x0 + pw;
    const xm = x0 + pw * 0.5;
    const dip = i % 2 === 0 ? 158 + (i === 0 || i === pleats - 2 ? 2 : 0) : 166;
    const flare = i === 0 ? -4 : i === pleats - 1 ? 4 : 0;
    const d = `M ${x0.toFixed(1)} ${topY} L ${x1.toFixed(1)} ${topY} Q ${(x1 + flare * 0.7).toFixed(1)} ${(topY + 46).toFixed(1)} ${(x1 + flare).toFixed(1)} ${(dip - 4).toFixed(1)} Q ${xm.toFixed(1)} ${(dip + 11).toFixed(1)} ${(x0 + flare * 0.5).toFixed(1)} ${(dip - 4).toFixed(1)} Z`;
    g.appendChild(
      el("path", {
        d,
        fill:
          i % 2 === 0 ? "url(#rlIntroPleatGrad)" : "url(#rlIntroPleatGradDeep)",
      })
    );
    g.appendChild(el("path", { d, fill: "url(#rlIntroValanceTopShadow)" }));
    trimPts.push({ x0: x0 + flare * 0.5, xm, x1: x1 + flare, dip });
  }

  let trim = `M ${trimPts[0].x0.toFixed(1)} ${(trimPts[0].dip - 5).toFixed(1)}`;
  for (const p of trimPts) {
    trim += ` Q ${p.xm.toFixed(1)} ${(p.dip + 10).toFixed(1)} ${p.x1.toFixed(1)} ${(p.dip - 5).toFixed(1)}`;
  }
  g.appendChild(
    el("path", {
      d: trim,
      fill: "none",
      stroke: "#6f4109",
      "stroke-width": "5",
      "stroke-linecap": "round",
      opacity: "0.75",
    })
  );
  g.appendChild(
    el("path", {
      d: trim,
      fill: "none",
      stroke: "#f3cf76",
      "stroke-width": "2.6",
      "stroke-dasharray": "4 2.5",
      "stroke-linecap": "round",
    })
  );

  for (let i = 0; i < trimPts.length; i++) {
    const p = trimPts[i];
    g.appendChild(makeMiniTassel(p.x0 + 6, p.dip - 3, 0.92));
    g.appendChild(makeMiniTassel(p.xm, p.dip + 2, 1.0));
    if (i === trimPts.length - 1) {
      g.appendChild(makeMiniTassel(p.x1 - 5, p.dip - 3, 0.92));
    }
  }
}

function buildClosedPanel(target: SVGGElement) {
  clearNode(target);
  const xStart = 266;
  const xEnd = 600;
  const topY = 152;
  const pleats = 8;
  const pw = (xEnd - xStart) / pleats;
  target.appendChild(
    el("rect", {
      x: xStart,
      y: topY,
      width: xEnd - xStart,
      height: 462,
      fill: "#7a4708",
    })
  );
  for (let i = 0; i < pleats; i++) {
    const x0 = xStart + i * pw;
    const x1 = x0 + pw;
    const xm = x0 + pw * 0.5;
    const hemY = i % 2 === 0 ? 608 : 614;
    const sw = i % 2 === 0 ? 1.5 : -1.5;
    const d = `M ${x0.toFixed(1)} ${topY} L ${x1.toFixed(1)} ${topY} C ${(x1 + sw).toFixed(1)} 320, ${(x1 - sw).toFixed(1)} 470, ${x1.toFixed(1)} ${(hemY - 3).toFixed(1)} Q ${xm.toFixed(1)} ${(hemY + 7).toFixed(1)} ${x0.toFixed(1)} ${(hemY - 3).toFixed(1)} C ${(x0 - sw).toFixed(1)} 470, ${(x0 + sw).toFixed(1)} 320, ${x0.toFixed(1)} ${topY} Z`;
    target.appendChild(
      el("path", {
        d,
        fill:
          i % 2 === 0 ? "url(#rlIntroPleatGrad)" : "url(#rlIntroPleatGradDeep)",
      })
    );
    target.appendChild(
      el("line", {
        x1: (xm - 2).toFixed(1),
        y1: "172",
        x2: (xm - 2).toFixed(1),
        y2: (hemY - 10).toFixed(1),
        stroke: "#ffecad",
        "stroke-width": i % 2 === 0 ? "2.6" : "1.8",
        opacity: "0.24",
      })
    );
  }
  target.appendChild(
    el("rect", {
      x: xStart,
      y: topY,
      width: xEnd - xStart,
      height: 74,
      fill: "url(#rlIntroDrapeTopShadow)",
    })
  );
  target.appendChild(
    el("rect", {
      x: xStart,
      y: 556,
      width: xEnd - xStart,
      height: 60,
      fill: "url(#rlIntroDrapeBotShadow)",
    })
  );
}

function buildSideCord(target: SVGGElement, knobX: number, dir: number) {
  clearNode(target);
  const g = el("g", { transform: `translate(${knobX}, 392)` });
  const loop = `M 0 2 C ${dir * 8} 26 ${dir * 8} 58 0 70 C ${-dir * 6} 58 ${-dir * 6} 26 0 2`;
  g.appendChild(
    el("path", {
      d: loop,
      fill: "none",
      stroke: "#8f5c13",
      "stroke-width": "5.5",
      "stroke-linecap": "round",
    })
  );
  g.appendChild(
    el("path", {
      d: loop,
      fill: "none",
      stroke: "#f6d880",
      "stroke-width": "3.1",
      "stroke-dasharray": "4 3.5",
      "stroke-linecap": "round",
    })
  );
  g.appendChild(
    el("circle", { cx: "0", cy: "0", r: "6.5", fill: "url(#rlIntroFinialGrad)" })
  );
  g.appendChild(
    el("ellipse", {
      cx: "0",
      cy: "71",
      rx: "7",
      ry: "5.5",
      fill: "url(#rlIntroFinialGrad)",
    })
  );
  g.appendChild(
    el("rect", { x: "-6", y: "76", width: "12", height: "5", rx: "2", fill: "#b87e1d" })
  );
  g.appendChild(
    el("path", {
      d: "M -6 80.5 L -12 118 Q 0 124 12 118 L 6 80.5 Z",
      fill: "url(#rlIntroTasselGrad)",
    })
  );
  for (let i = -5; i <= 5; i++) {
    g.appendChild(
      el("line", {
        x1: (i * 1.05).toFixed(1),
        y1: "82",
        x2: (i * 2.05).toFixed(1),
        y2: "119",
        stroke: i % 2 === 0 ? "#6d4009" : "#fae39c",
        "stroke-width": "0.8",
        opacity: "0.68",
      })
    );
  }
  target.appendChild(g);
}

function buildOpenDrape(target: SVGGElement) {
  clearNode(target);
  const folds: Array<[number, number, number, number, number, number, number]> = [
    [266, 304, 270, 286, 266, 294, 608],
    [296, 336, 282, 298, 286, 314, 614],
    [328, 372, 294, 310, 306, 334, 616],
    [364, 412, 306, 322, 326, 354, 610],
    [402, 452, 316, 332, 344, 372, 598],
    [442, 488, 326, 342, 358, 386, 582],
  ];
  target.appendChild(
    el("path", {
      d: "M 266 154 L 488 154 C 464 264 416 358 342 426 C 368 486 382 544 386 582 Q 326 626 266 608 C 268 538 274 474 270 422 C 266 330 264 238 266 154 Z",
      fill: "#7c4808",
    })
  );
  folds.forEach(([tx0, tx1, wx0, wx1, bx0, bx1, by], idx) => {
    const wy = 426 + idx * 1.5;
    const c1y = 262 + idx * 8;
    const c2y = 358 + idx * 5;
    const d = `M ${tx0} 154 L ${tx1} 154 C ${tx1 - (tx1 - wx1) * 0.28} ${c1y}, ${wx1 + (tx1 - wx1) * 0.36} ${c2y}, ${wx1} ${wy} C ${wx1 + (bx1 - wx1) * 0.4} 486, ${bx1 + 4} 548, ${bx1} ${by} Q ${((bx0 + bx1) / 2).toFixed(1)} ${(by + 11).toFixed(1)} ${bx0} ${(by + 2).toFixed(1)} C ${bx0 - 2} 548, ${wx0 + (bx0 - wx0) * 0.35} 486, ${wx0} ${wy} C ${wx0 + (tx0 - wx0) * 0.34} ${c2y}, ${tx0 - (tx0 - wx0) * 0.26} ${c1y}, ${tx0} 154 Z`;
    target.appendChild(
      el("path", {
        d,
        fill:
          idx % 2 === 0 ? "url(#rlIntroPleatGrad)" : "url(#rlIntroPleatGradDeep)",
      })
    );
  });
  target.appendChild(
    el("path", {
      d: "M 264 150 L 490 150 L 468 228 L 264 218 Z",
      fill: "url(#rlIntroDrapeTopShadow)",
    })
  );

  const rope = "M 262 394 Q 294 422 344 436";
  target.appendChild(
    el("path", {
      d: rope,
      fill: "none",
      stroke: "#8f5c13",
      "stroke-width": "7.5",
      "stroke-linecap": "round",
    })
  );
  target.appendChild(
    el("path", {
      d: rope,
      fill: "none",
      stroke: "#f6d880",
      "stroke-width": "4.6",
      "stroke-dasharray": "5 4",
      "stroke-linecap": "round",
    })
  );
  target.appendChild(
    el("ellipse", {
      cx: "342",
      cy: "438",
      rx: "6",
      ry: "10",
      fill: "none",
      stroke: "#b87f20",
      "stroke-width": "4",
    })
  );

  const t = el("g", { transform: "translate(342, 446)" });
  t.appendChild(
    el("path", {
      d: "M -2 -8 Q -3 12 -1 28 M 2 -8 Q 4 12 2 28",
      fill: "none",
      stroke: "#a36c17",
      "stroke-width": "3",
      "stroke-linecap": "round",
    })
  );
  t.appendChild(
    el("ellipse", {
      cx: "0",
      cy: "31",
      rx: "7.5",
      ry: "6",
      fill: "url(#rlIntroFinialGrad)",
    })
  );
  t.appendChild(
    el("rect", {
      x: "-6.5",
      y: "36",
      width: "13",
      height: "5",
      rx: "2",
      fill: "#b87e1d",
    })
  );
  t.appendChild(
    el("path", {
      d: "M -6.5 40.5 L -12.5 82 Q 0 88 12.5 82 L 6.5 40.5 Z",
      fill: "url(#rlIntroTasselGrad)",
    })
  );
  for (let i = -5; i <= 5; i++) {
    t.appendChild(
      el("line", {
        x1: (i * 1.1).toFixed(1),
        y1: "42",
        x2: (i * 2.15).toFixed(1),
        y2: "83",
        stroke: i % 2 === 0 ? "#6d4009" : "#fae39c",
        "stroke-width": "0.8",
        opacity: "0.68",
      })
    );
  }
  target.appendChild(t);
}

export interface RoyalIntroCurtainSvgRefs {
  valanceGroup: SVGGElement | null;
  v4ClosedLeft: SVGGElement | null;
  v4ClosedRight: SVGGElement | null;
  v4CordLeft: SVGGElement | null;
  v4CordRight: SVGGElement | null;
  v3DrapeLeft: SVGGElement | null;
  v3DrapeRight: SVGGElement | null;
}

export function populateRoyalIntroCurtainSvg(refs: RoyalIntroCurtainSvgRefs) {
  if (refs.valanceGroup) buildValance(refs.valanceGroup);
  if (refs.v4ClosedLeft) buildClosedPanel(refs.v4ClosedLeft);
  if (refs.v4ClosedRight) buildClosedPanel(refs.v4ClosedRight);
  if (refs.v4CordLeft) buildSideCord(refs.v4CordLeft, 261, -1);
  if (refs.v4CordRight) buildSideCord(refs.v4CordRight, 939, 1);
  if (refs.v3DrapeLeft) buildOpenDrape(refs.v3DrapeLeft);
  if (refs.v3DrapeRight) buildOpenDrape(refs.v3DrapeRight);
}
