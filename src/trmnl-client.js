import debug from 'debug';

// - - - - - - - - - - - - - - - - - - - - - - - - - - - -

const log = debug('home-trmnl:trmnl-client');

// - - - - - - - - - - - - - - - - - - - - - - - - - - - -

const TrmnlFirmwareApiUri   = 'https://trmnl.com/api/firmware';
const TrmnlModelsApiUri     = 'https://trmnl.com/api/models';
const TrmnlPalettesApiUri   = 'https://trmnl.com/api/palettes';
const TrmnlClientTimeout    = 5000;
const TrmnlFirmwareCacheAge = 21600000;

// - - - - - - - - - - - - - - - - - - - - - - - - - - - -

function parseTrmnlFirmware (body)
{
	const firmware = {};

	for (const { model, url, latest : version } of body.data)
	{
		if (url && version)
		{
			firmware[model] = { url, version };
		}
	}

	return firmware;
}

function parseTrmnlModels (body)
{
	const models = [];

	for (const entry of body.data)
	{
		let id                = entry['name'],
			rotation          = entry['rotation'],
			width             = entry['width'],
			height            = entry['height'],
			css               = entry['css'],
			mimeType          = entry['mime_type'],
			imageSizeLimit    = entry['image_size_limit'],
			supportedPalettes = entry['palette_ids'],
			defaultPalette    = entry['default_palette_id'],
			styles            = [],
			orientation       = 'landscape';

		if (css)
		{
			styles = [
				css['classes']['device'],
				css['classes']['size'],
				css['classes']['density']
			];
		}

		// This means that the device is a native portrait
		// device, however the API returns the height and
		// width as though the device was in portrait.
		if (
			(rotation / 90) % 2 === 1
		)
		{
			orientation = 'portrait';

			// Swap.
			[width, height] = [height, width];
		}

		models.push({
			id,
			width,
			height,
			orientation,
			mimeType,
			imageSizeLimit,
			styles,
			supportedPalettes,
			defaultPalette
		});
	}

	return models;
}

function parseTrmnlPalettes (body)
{
	const palettes = [];

	for (const entry of body.data)
	{
		const id = entry['id'];

		const styles = [
			entry['framework_class']
		];

		const colors = entry['colors']
			?.map(hex => [
				parseInt(hex.slice(1, 3), 16),
				parseInt(hex.slice(3, 5), 16),
				parseInt(hex.slice(5, 7), 16)
			]) ?? [];

		const colorCount = colors.length || (
			entry['grayscale_bit_depth'] != null ? null : entry['grays']
		);

		palettes.push({
			id,
			styles,
			colors,
			colorCount
		});
	}

	return palettes;
}

// - - - - - - - - - - - - - - - - - - - - - - - - - - - -

export class TrmnlClient
{
	#models            = null;
	#palettes          = null;
	#firmware          = null;
	#firmwareCheckedAt = null;

	async getDeviceModels ()
	{
		if (!this.#models)
		{
			log('Loading TRMNL device models into memory.');

			let response;

			try
			{
				response = await fetch(TrmnlModelsApiUri, {
					signal : AbortSignal.timeout(TrmnlClientTimeout)
				});
			}
			catch (cause)
			{
				throw new Error('Failed to retrieve device models due to a network error.', {
					cause
				});
			}

			if (!response.ok)
			{
				throw new Error(`Failed to retrieve device models due to receiving a ${response.status} status code from the TRMNL API.`);
			}

			let models;

			try
			{
				models = parseTrmnlModels(
					await response.json()
				);
			}
			catch (cause)
			{
				throw new Error('Failed to retrieve device models due to the server response being malformed.', {
					cause
				});
			}

			this.#models = models;
		}

		return this.#models;
	}

	async getDisplayPalettes ()
	{
		if (!this.#palettes)
		{
			log('Loading TRMNL display palettes into memory.');

			let response;

			try
			{
				response = await fetch(TrmnlPalettesApiUri, {
					signal : AbortSignal.timeout(TrmnlClientTimeout)
				});
			}
			catch (cause)
			{
				throw new Error('Failed to retrieve display palettes due to a network error.', {
					cause
				});
			}

			if (!response.ok)
			{
				throw new Error(`Failed to retrieve display palettes due to receiving a ${response.status} status code from the TRMNL API.`);
			}

			let palettes;

			try
			{
				palettes = parseTrmnlPalettes(
					await response.json()
				);
			}
			catch (cause)
			{
				throw new Error('Failed to retrieve display palettes due to the server response being malformed.', {
					cause
				});
			}

			this.#palettes = palettes;
		}

		return this.#palettes;
	}

	async getLatestFirmware (model)
	{
		const firmwareCheckedAt = Date.now();

		if (
			!this.#firmware || this.#firmwareCheckedAt + TrmnlFirmwareCacheAge <= firmwareCheckedAt
		)
		{
			log('Loading TRMNL firmware into memory.');

			let response;

			try
			{
				response = await fetch(TrmnlFirmwareApiUri, {
					signal : AbortSignal.timeout(TrmnlClientTimeout)
				});
			}
			catch (cause)
			{
				throw new Error('Failed to retrieve latest firmware due to a network error.', {
					cause
				});
			}

			if (!response.ok)
			{
				throw new Error(`Failed to retrieve latest firmware due to receiving a ${response.status} status code from the TRMNL API.`);
			}

			let firmware;

			try
			{
				firmware = parseTrmnlFirmware(
					await response.json()
				);
			}
			catch (cause)
			{
				throw new Error('Failed to retrieve latest firmware due to the server response being malformed.', {
					cause
				});
			}

			this.#firmware          = firmware;
			this.#firmwareCheckedAt = firmwareCheckedAt;
		}

		return this.#firmware[model] ?? null;
	}

	async getDeviceModel (id)
	{
		const models = await this.getDeviceModels();

		if (models)
		{
			return models.find(m => m.id === id) || null;
		}

		return null;
	}

	async getDisplayPalette (id)
	{
		const palettes = await this.getDisplayPalettes();

		if (palettes)
		{
			return palettes.find(p => p.id === id) || null;
		}

		return null;
	}
}
