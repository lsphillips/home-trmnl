import debug from 'debug';
import {
	LayoutFactory
} from './layout-factory.js';
import {
	PanelLoader
} from './panel-loader.js';
import {
	ConfigReader
} from './config-reader.js';
import {
	TrmnlClient
} from './trmnl-client.js';
import {
	DeviceManager
} from './device-manager.js';
import {
	PanelRenderer
} from './panel-renderer.js';
import {
	HtmlRenderer
} from './html-renderer.js';
import {
	ImageRenderer
} from './image-renderer.js';
import {
	ScreenRenderer
} from './screen-renderer.js';
import {
	startApiServer
} from './api/server.js';

// - - - - - - - - - - - - - - - - - - - - - - - - - - - -

const log = debug('home-trmnl:startup');

// Startup logs should always be produced regardless of
// environment configuration.
log.enabled = true;

// - - - - - - - - - - - - - - - - - - - - - - - - - - - -

export async function startHomeTrmnl (env, {
	configFile,
	panelsDirectory
})
{
	const trmnlClient   = new TrmnlClient();
	const layoutFactory = new LayoutFactory();
	const panelLoader   = new PanelLoader();

	// Fetch supported device models.
	let models;

	try
	{
		models = await trmnlClient.getDeviceModels();
	}
	catch (error)
	{
		log('Support device models could not be retrieved. %s', error.message);

		return null;
	}

	// Load screen panel scripts.
	let panels;

	try
	{
		panels = await panelLoader
			.loadExternalPanels(panelsDirectory);
	}
	catch (error)
	{
		log('Panels could not be loaded. %s', error.message);

		return null;
	}

	// Fetch supported layouts.
	const layouts = layoutFactory.getSupportedLayouts();

	// Read and parse configuration.
	let config;

	try
	{
		config = await new ConfigReader({
			panels,
			layouts,
			models
		})
			.readConfig(env, configFile);
	}
	catch (error)
	{
		log('Configuration file could not be read and parsed. %s', error.message);

		return null;
	}

	const {
		devices,
		settings : {
			hostname,
			useSandboxRendering
		}
	} = config;

	// Initialize a device manager.
	const deviceManager = new DeviceManager({
		screenRenderer : new ScreenRenderer({
			layoutFactory,
			panelRenderer : new PanelRenderer(panels),
			htmlRenderer  : new HtmlRenderer({
				useSandboxRendering
			}),
			imageRenderer : new ImageRenderer()
		}),
		trmnlClient
	});

	// Register devices from configuration.
	for (const device of devices)
	{
		try
		{
			await deviceManager.registerDevice(device);
		}
		catch (error)
		{
			log('Device %s failed to register. %s', device.id, error.message);

			return null;
		}
	}

	// Start API server.
	const server = startApiServer({
		hostname
	}, {
		deviceManager
	});

	log('Home TRMNL server is running on port %d.', server.port);

	return server;
}
