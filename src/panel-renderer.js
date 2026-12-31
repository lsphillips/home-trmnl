import {
	createHash
} from 'node:crypto';
import debug from 'debug';
import {
	problem
} from './components/problem.js';

// - - - - - - - - - - - - - - - - - - - - - - - - - - - -

const log = debug('home-trmnl:panel-renderer');

// - - - - - - - - - - - - - - - - - - - - - - - - - - - -

function renderErrorPanel ()
{
	const html = problem({
		message : 'An unexpected error occurred!'
	});

	return {
		html
	};
}

// - - - - - - - - - - - - - - - - - - - - - - - - - - - -

export class PanelRenderer
{
	#panels = null;
	#cache  = {};

	constructor (panels)
	{
		this.#panels = panels;
	}

	async renderPanel (name, settings)
	{
		const hash = createHash('sha256')
			.update(
				name + '#' + JSON.stringify(settings)
			)
			.digest('hex');

		log('Rendering a %s panel with settings hash %s.', name, hash);

		if (
			!this.#cache[hash]
		)
		{
			const Panel = this.#panels[name];

			if (!Panel)
			{
				log('Panel %s is not recognized.', name);

				return renderErrorPanel();
			}

			log('Initializing a %s panel with settings hash %s.', name, hash);

			this.#cache[hash] = this.#createInitializedPanel(Panel, settings)
				.catch(error =>
				{
					log('A %s panel failed to initialize. %s', name, error);

					delete this.#cache[hash];

					return null;
				});
		}

		const panel = await this.#cache[hash];

		if (!panel)
		{
			return renderErrorPanel();
		}

		try
		{
			return await panel.render();
		}
		catch (error)
		{
			log('A %s panel failed to render. %s', name, error);

			return renderErrorPanel();
		}
	}

	async #createInitializedPanel (Panel, settings)
	{
		const panel = new Panel();

		await panel.init(settings);

		return panel;
	}
}
