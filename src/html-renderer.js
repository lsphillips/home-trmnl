import debug from 'debug';
import {
	launch
} from 'puppeteer';

// - - - - - - - - - - - - - - - - - - - - - - - - - - - -

const log = debug('home-trmnl:html-renderer');

// - - - - - - - - - - - - - - - - - - - - - - - - - - - -

export class HtmlRenderer
{
	#browser             = null;
	#launch              = null;
	#useSandboxRendering = true;

	constructor ({
		useSandboxRendering
	})
	{
		this.#useSandboxRendering = useSandboxRendering;
	}

	async render (html, {
		width,
		height
	})
	{
		if (!this.#browser?.connected)
		{
			this.#launch ??= this.#launchBrowser();

			// Wait.
			await this.#launch;
		}

		log('Creating a new browser page.');

		const page = await this.#browser.newPage()

		try
		{
			log('Setting browser page size to %s x %s', width, height);

			await page.setViewport({
				width,
				height
			});

			log('Rendering HTML content in browser page.');

			await page.setContent(html);

			log('Capturing screenshot of browser page.');

			return Buffer.from(
				await page.screenshot()
			);
		}
		finally
		{
			await page.close();
		}
	}

	async #launchBrowser ()
	{
		log('Launching browser.');

		try
		{
			await this.#browser?.close();

			this.#browser = await launch({
				args : this.#useSandboxRendering ? [] : ['--no-sandbox', '--disable-setuid-sandbox']
			});
		}
		finally
		{
			this.#launch = null;
		}
	}
}
