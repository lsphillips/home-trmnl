import {
	Glob
} from 'bun';
import {
	pathToFileURL
} from "node:url";
import {
	parse
} from 'node:path';
import debug from 'debug';
import * as z from "zod";
import {
	Panel
} from './panel.js';

// - - - - - - - - - - - - - - - - - - - - - - - - - - - -

const log = debug('home-trmnl:panel-loader');

// - - - - - - - - - - - - - - - - - - - - - - - - - - - -

export class PanelLoader
{
	async loadExternalPanels (cwd)
	{
		const panels = {};

		for await (
			const file of new Glob('*.js').scan({ cwd, absolute : true })
		)
		{
			const module = pathToFileURL(file);

			const {
				default : panel
			} = await import(module);

			if (
				!Panel.isPrototypeOf(panel)
			)
			{
				throw new Error(`Panel ${module} does not export a class that extends the base "Panel" class.`);
			}

			if (panel.schema && panel.schema instanceof z.ZodType === false)
			{
				throw new Error(`Panel ${module} does not export a class with a static schema property defining a valid Zod schema.`);
			}

			const {
				name
			} = parse(file);

			log('Loaded panel %s from %s.', name, file);

			panels[name] = panel;
		}

		return panels;
	}
}
