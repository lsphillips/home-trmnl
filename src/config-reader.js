import * as z from 'zod';
import debug from 'debug';

// - - - - - - - - - - - - - - - - - - - - - - - - - - - -

const log = debug('home-trmnl:config-reader');

// - - - - - - - - - - - - - - - - - - - - - - - - - - - -

function isDeviceValid ({ palette, model }, models)
{
	if (palette == null)
	{
		return true;
	}

	return models.find(m => m.id === model)?.supportedPalettes.includes(palette);
}

function readEnvironmentVariables (env)
{
	const settings = {
		hostname            : 'localhost',
		useSandboxRendering : true
	};

	const hostname = env.HT_HOST?.trim();

	if (hostname)
	{
		settings.hostname = hostname;

		log('Server host has been configured to %s using the HT_HOST environment variable.', hostname);
	}

	const disableSandboxRendering = env.HT_DISABLE_SANDBOX_RENDERING?.trim()?.toLowerCase();

	if (disableSandboxRendering === 'true' || disableSandboxRendering === '1')
	{
		settings.useSandboxRendering = false;

		log('Sandbox rendering has been disabled using the HT_DISABLE_SANDBOX_RENDERING environment variable.');
	}

	return settings;
}

// - - - - - - - - - - - - - - - - - - - - - - - - - - - -

export class ConfigReader
{
	#schema = null;

	constructor ({
		panels,
		layouts,
		models
	})
	{
		this.#schema = z.object({
			devices : z.array(z.object({
				id             : z.string().trim().min(1),
				key            : z.string().min(16),
				address        : z.mac().trim().toUpperCase(),
				autoUpdate     : z.boolean().default(true),
				model          : z.enum(
					models.map(m => m.id)
				),
				palette        : z.string().trim().optional(),
				rotation       : z.number().min(0).max(270).multipleOf(90).default(0),
				displayTimeout : z.int().min(5).max(60).default(60),
				playlist       : z.array(z.discriminatedUnion('layout', layouts.map(layout => z.object({
					layout : z.literal(layout.name),
					panels : z.array(z.discriminatedUnion('name', Object.keys(panels).map(name => z.object({
						name     : z.literal(name),
						settings : panels[name].schema ?? z.never().optional()
					})))).length(layout.panels),
					duration : z.int().positive().default(300)
				})))).min(1)
			}).refine(device => isDeviceValid(device, models)))
		});
	}

	async readConfig (env, path)
	{
		log('Reading configuration file %s.', path);

		let file;

		try
		{
			file = Bun.YAML.parse(
				await Bun.file(path).text()
			);
		}
		catch
		{
			throw new Error(`Configuration file ${path} does not exist or is not a valid YAML file.`);
		}

		log('Parsing configuration file.');

		let config;

		try
		{
			config = this.#schema.parse(file);
		}
		catch (cause)
		{
			cause.issues?.forEach(i => log(`${ i.message } at ${ i.path.join('.') }`));

			throw new Error(`Configuration file ${path} is not valid.`, {
				cause
			});
		}

		config.settings = readEnvironmentVariables(env);

		return config;
	}
}
