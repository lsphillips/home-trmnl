import debug from 'debug';

// - - - - - - - - - - - - - - - - - - - - - - - - - - - -

const log = debug('home-trmnl:screen-renderer');

// - - - - - - - - - - - - - - - - - - - - - - - - - - - -

export class ScreenRenderer
{
	#layoutFactory = null;
	#panelRenderer = null;
	#htmlRenderer  = null;
	#imageRenderer = null;

	constructor ({
		layoutFactory,
		panelRenderer,
		htmlRenderer,
		imageRenderer
	})
	{
		this.#panelRenderer = panelRenderer;
		this.#htmlRenderer  = htmlRenderer;
		this.#layoutFactory = layoutFactory;
		this.#imageRenderer = imageRenderer;
	}

	async renderScreen (screen, profile)
	{
		const {
			width,
			height,
			mimeType,
			imageSizeLimit
		} = profile;

		const layout = this.#layoutFactory.getLayout(screen.layout, profile);

		const panels = await Promise.all(
			screen.panels.map(p => this.#panelRenderer.renderPanel(p.name, p.settings))
		);

		log('Composing a %s x %s using layout %s.', width, height, screen.layout);

		const html = layout(
			panels.map(p => p.html)
		);

		const view = await this.#htmlRenderer.render(html, profile);

		log('Converting screen to TRMNL compliant image.');

		const image = await this.#imageRenderer.render(view, profile);

		if (imageSizeLimit && image.length >= imageSizeLimit)
		{
			throw new Error(`Rendered screen is ${image.length} bytes hitting or exceeding the size limit of ${imageSizeLimit} bytes.`);
		}

		return {
			image,
			mimeType,
			html
		};
	}
}
