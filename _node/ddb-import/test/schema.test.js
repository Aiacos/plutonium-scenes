import {test} from "node:test";
import assert from "node:assert/strict";
import fs from "fs";
import Ajv2020 from "ajv/dist/2020.js";
import {patchSharedSchema} from "../schema.js";
import {convertLights} from "../convert.js";

const readSchema = () => JSON.parse(fs.readFileSync("test/schema/shared.json", "utf8"));

/** A validator for one light, against the given `shared.json`. */
const getLightValidator = schema => new Ajv2020({strict: false})
	.addSchema(schema)
	.compile({$ref: "shared.json#/$defs/light"});

const IDENTITY = {s: 1, tx: 0, ty: 0};
const FRAME = {gridSize: 100, gridDistance: 5, gridUnits: "ft"};

/** A darkness source as exported by DDB Importer ("Map 1: Mine Tunnels", DDE). */
const DDB_DARKNESS_LIGHT = {
	x: 100,
	y: 200,
	rotation: 0,
	walls: true,
	vision: false,
	hidden: false,
	config: {
		negative: true,
		priority: 0,
		alpha: 0.2,
		angle: 360,
		bright: 10,
		dim: 20,
		color: "#100917",
		coloration: 1,
		attenuation: 0.5,
		luminosity: 0.5,
		saturation: 0,
		contrast: 0,
		shadows: 0,
		animation: {type: "denseSmoke", speed: 5, intensity: 5, reverse: false},
		darkness: {min: 0, max: 1},
	},
};

test("a converted DDB darkness source stays one and validates once the schema is patched", () => {
	const [light] = convertLights({lights: [DDB_DARKNESS_LIGHT], xf: IDENTITY, frameDdb: FRAME, framePlut: FRAME});
	assert.equal(light.config.negative, true);
	assert.deepEqual([light.x, light.y, light.config.bright, light.config.dim], [100, 200, 10, 20]);

	const schema = readSchema();
	patchSharedSchema(schema);
	const validate = getLightValidator(schema);
	assert.equal(validate(light), true, JSON.stringify(validate.errors));
});

test("the patched schema still rejects default and unknown light config keys", () => {
	const schema = readSchema();
	patchSharedSchema(schema);
	const validate = getLightValidator(schema);
	const base = {x: 0, y: 0, config: {bright: 1, dim: 2}};

	assert.equal(validate(base), true);
	assert.equal(validate({...base, config: {...base.config, priority: 10}}), true);
	assert.equal(validate({...base, config: {...base.config, negative: false}}), false);
	assert.equal(validate({...base, config: {...base.config, gradual: true}}), false);
});

test("patchSharedSchema adds map flags and reports no change the second time", () => {
	const schema = readSchema();
	patchSharedSchema(schema);
	assert.deepEqual(schema.$defs.map.properties.flags, {type: "object"});
	assert.equal(patchSharedSchema(schema), false);
});
