import debug from 'debug';
import {
	Hono
} from 'hono';
import {
	installApiEndpoints
} from './endpoints.js';

// - - - - - - - - - - - - - - - - - - - - - - - - - - - -

const log = debug('home-trmnl:api');

// - - - - - - - - - - - - - - - - - - - - - - - - - - - -

export function startApiServer ({
	hostname = 'localhost',
	port     = 1992
}, {
	deviceManager
})
{
	const app = new Hono({
		strict : false
	});

	// Log all requests.
	app.use('*', async (context, next) =>
	{
		await next();

		log('Responded with a %s status code to request %s %s.', context.res.status, context.req.method, context.req.path);
	});

	// Log all unhandled errors.
	app.onError((error, context) =>
	{
		log('An unexpected error occurred whilst handling request [%s] %s. %s', context.req.method, context.req.url, error.message);

		return context.body(null, 500);
	});

	// Install API endpoints.
	installApiEndpoints(app, {
		deviceManager
	});

	// Start server.
	const server = Bun.serve({
		hostname, port, fetch : app.fetch
	});

	log('Home TRMNL server is running on port %d.', server.port);

	return server;
}
