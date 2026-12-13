/**
 * Additions to upstream's `test/schema/shared.json` for what only the generated data carries.
 * Applied at build time, so `test/` stays untouched on `main`.
 */

/**
 * Light config keys Foundry has, `LightDataOptimizer` keeps when they differ from the default, and
 * upstream's schema does not list. DDB scenes use darkness sources (`negative: true`).
 */
const LIGHT_CONFIG_PROPERTIES = {
	negative: {const: true},
	priority: {type: "number"},
};

/**
 * @param {object} schema The parsed `shared.json`; modified in place.
 * @return {boolean} Whether anything was added.
 */
export const patchSharedSchema = schema => {
	let isChanged = false;
	const add = (properties, key, value) => {
		if (properties[key]) return;
		properties[key] = value;
		isChanged = true;
	};

	// Map entries carry scene `flags` (creature placements), which Plutonium copies onto the scene
	add(schema.$defs.map.properties, "flags", {type: "object"});

	const lightConfig = schema.$defs.light.properties.config.properties;
	for (const [key, value] of Object.entries(LIGHT_CONFIG_PROPERTIES)) add(lightConfig, key, value);

	return isChanged;
};
