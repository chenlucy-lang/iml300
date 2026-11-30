// shield.js: the "silicon shield" sketch (p5.js), drawn into #shield-sketch on shield.html.
// Changes from the original paste: the canvas and every control are placed inside #shield-sketch
// (instead of the bottom of the page), the canvas fits its column, and the controls get classes
// so shield.html can style them for the dark page. The preset buttons were removed.

let colors = ["#F6E2BE", "#356BB3", "#FBBC2E", "#EC3245", "#FFFFFF"];
let names = ["Everything else", "Chip leverage", "US backing", "Uncertainty and pressure", "Neutral"];

let mySeed;
let t = 0;
let reshoreSlider, armsSlider, claritySlider, legendDiv;
let lastKey = "";
let sketchBox;

// the canvas is as wide as its column, up to 800px, and square
function sketchSize() {
	let w = sketchBox ? sketchBox.elt.clientWidth : 800;
	return constrain(w || 800, 240, 800);
}

function setup() {
	sketchBox = select("#shield-sketch");

	let c = createCanvas(sketchSize(), sketchSize());
	c.parent(sketchBox);

	rectMode(CENTER);
	ellipseMode(CENTER);
	mySeed = floor(random(1, 100000));

	legendDiv = createDiv("");
	legendDiv.parent(sketchBox);
	legendDiv.class("shield-legend");

	reshoreSlider = makeSlider("Advanced chips moved to the US (%)", 0, 60, 10);
	armsSlider = makeSlider("US arms sales flowing", 0, 100, 40);
	claritySlider = makeSlider("US commitment clarity", 0, 100, 30);
}

function windowResized() {
	resizeCanvas(sketchSize(), sketchSize());
}

function draw() {
	randomSeed(mySeed);
	clear(); // transparent canvas: the page's black shows through instead of a white square

	push();
	translate(width / 2, height / 2);
	stroke(255); // white outlines and connecting lines, so they show on the black page
	strokeWeight(1);
	recCircle(0, 0, width / 1.35, 3);
	pop();

	let backing = (armsSlider.value() + claritySlider.value()) / 2;
	t += 0.4 + (1.2 * (100 - backing)) / 100;

	updateLegend();
}

function recCircle(xc, yc, mySize, level) {
	level -= 1;
	fill(generateColor());
	push();
	translate(xc, yc);
	circle(0, 0, mySize / 2.12);
	pop();
	fill(generateColor());
	circle(xc, yc, mySize / 4.24);
	let dd = dist(0, 0, xc, yc);

	if (dd < width / 2) {
		line(0, 0, xc, yc);
		fill(0);
		circle(0, 0, mySize / 10);
	}

	if (level >= 0) {
		push();
		translate(xc, yc);
		let speed = random(0.01, 0.005);
		rotate(random([-1, 1]) * speed * t);
		recCircle(-mySize / 4, -mySize / 4, mySize / 2, level);
		recCircle(mySize / 4, mySize / 4, mySize / 2, level);
		recCircle(-mySize / 4, mySize / 4, mySize / 2, level);
		pop();
	}
}

function colorWeights() {
	let cost = 100 - reshoreSlider.value() * 1.3;
	let backing = (armsSlider.value() + claritySlider.value()) / 2;
	return [25, cost, backing, 100 - backing, 20];
}

function generateColor() {
	let w = colorWeights();
	let x = random(w.reduce((s, v) => s + v, 0));
	for (let i = 0; i < 4; i++) {
		if (x < w[i]) return colors[i];
		x -= w[i];
	}
	return colors[4];
}

function makeSlider(label, min, max, start) {
	let wrap = createDiv("");
	wrap.parent(sketchBox);
	wrap.class("shield-row");
	let text = createSpan(label);
	text.parent(wrap);
	let s = createSlider(min, max, start, 1);
	s.parent(wrap);
	return s;
}

function updateLegend() {
	let key = reshoreSlider.value() + "," + armsSlider.value() + "," + claritySlider.value();
	if (key === lastKey) return;
	lastKey = key;

	let w = colorWeights();
	let total = w.reduce((s, v) => s + v, 0);
	let html = [1, 2, 3, 0]
		.map(
			(i) =>
				`<span style="margin-right:16px"><span style="display:inline-block;width:12px;height:12px;border:1px solid #999;background:${colors[i]};margin-right:6px"></span>${names[i]} ${round((100 * w[i]) / total)}%</span>`
		)
		.join("");
	legendDiv.html(html);
}