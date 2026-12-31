import {
	resolve
} from 'node:path';
import {
	startHomeTrmnl
} from './src/home-trmnl.js';

// - - - - - - - - - - - - - - - - - - - - - - - - - - - -

const [
	configFile,
	panelsDirectory
] = process.argv.slice(2);

const server = await startHomeTrmnl(process.env, {
	configFile      : resolve(configFile),
	panelsDirectory : resolve(panelsDirectory)
});

if (server == null)
{
	process.exitCode = 1;
}
