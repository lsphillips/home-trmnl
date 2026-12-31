import debug from 'debug';

// - - - - - - - - - - - - - - - - - - - - - - - - - - - -

const log = debug('home-trmnl:device-manager');

// - - - - - - - - - - - - - - - - - - - - - - - - - - - -

function versionToNumber (version)
{
	const [
		major,
		minor,
		patch
	] = version.split('.');

	return (parseInt(major, 10) * 10000000) + (parseInt(minor, 10) * 100000) + parseInt(patch, 10);
}

// - - - - - - - - - - - - - - - - - - - - - - - - - - - -

export class DeviceManager
{
	#trmnlClient    = null;
	#screenRenderer = null;
	#devices        = {};

	constructor ({
		trmnlClient,
		screenRenderer
	})
	{
		this.#trmnlClient    = trmnlClient;
		this.#screenRenderer = screenRenderer;
	}

	async registerDevice (device)
	{
		const existing = this.#devices[device.address];

		if (existing)
		{
			throw new Error(`Cannot add device ${device.id}, it has the same MAC address as device ${existing.id}.`);
		}

		const model = await this.#trmnlClient.getDeviceModel(device.model);

		if (!model)
		{
			throw new Error(`Device ${device.id} is not of a recognized model.`);
		}

		let palette;

		if (device.palette)
		{
			palette = await this.#trmnlClient.getDisplayPalette(device.palette);
		}
		else
		{
			log('Device %s does not have a display palette configured. Using the default palette %s for the model.', device.id, model.defaultPalette);

			palette = await this.#trmnlClient.getDisplayPalette(model.defaultPalette);
		}

		if (!palette)
		{
			throw new Error(`Device ${device.id} is not configured with a recognized display palette.`);
		}

		const {
			id,
			address,
			key,
			rotation,
			autoUpdate,
			displayTimeout,
			playlist
		} = device;

		const profile = {
			rotation,
			model          : model.id,
			width          : model.width,
			height         : model.height,
			orientation    : model.orientation,
			mimeType       : model.mimeType,
			imageSizeLimit : model.imageSizeLimit,
			colorCount     : palette.colorCount,
			colors         : palette.colors,
			styles         : [...model.styles, ...palette.styles]
		};

		if (
			(rotation / 90) % 2 === 1
		)
		{
			profile.orientation = profile.orientation === 'landscape' ? 'portrait' : 'landscape';

			// Swap.
			[profile.width, profile.height] = [profile.height, profile.width];
		}

		this.#devices[address] = {
			id,
			address,
			key,
			autoUpdate,
			profile,
			displayTimeout,
			playlist,
			screen   : -1,
			display  : null,
			firmware : null,
			rssi     : null,
			battery  : {
				percentage : null,
				voltage    : null
			}
		};

		log('Successfully registered device %s with address %s.', id, address);
	}

	async getDevice (address)
	{
		const device = this.#devices[address];

		if (!device)
		{
			return null;
		}

		const {
			id,
			firmware,
			battery,
			rssi,
			autoUpdate,
			profile,
			displayTimeout
		} = device;

		return {
			id,
			address,
			firmware,
			battery,
			rssi,
			autoUpdate,
			profile,
			displayTimeout
		};
	}

	async getDeviceKey (address)
	{
		return this.#devices[address]?.key;
	}

	async isDeviceAuthorized (address, key)
	{
		if (key == null)
		{
			return false;
		}

		return await this.getDeviceKey(address) === key;
	}

	async getDeviceUpdate (address)
	{
		const device = this.#devices[address];

		if (!device?.firmware || !device?.autoUpdate)
		{
			return null;
		}

		let firmware;

		try
		{
			firmware = await this.#trmnlClient.getLatestFirmware(device.profile.model);
		}
		catch (error)
		{
			log('Could not lookup the latest firware for device %s due to an unexpected error. %s', device.id, error.message);

			return null;
		}

		if (!firmware)
		{
			log('Could not find any firmware for device %s.', device.id);

			return null;
		}

		if (
			versionToNumber(firmware.version) > versionToNumber(device.firmware)
		)
		{
			log('Device %s is running firmware version %s which is lower than the latest version (%s).', device.id, device.firmware, firmware.version);

			return firmware;
		}

		return null;
	}

	async getDeviceDisplay (address)
	{
		const device = this.#devices[address];

		if (!device || !device.display)
		{
			return null;
		}

		return await device.display;
	}

	async updateDeviceState (address, {
		firmware,
		battery,
		rssi
	})
	{
		const device = this.#devices[address];

		if (!device)
		{
			throw new Error(`Could not update device state. Device with address ${address} does not exist.`);
		}

		if (firmware != null)
		{
			device.firmware = firmware;

			log('Updated device %s, to have firmware version %s.', device.id, firmware);
		}

		if (battery != null)
		{
			let {
				voltage    = null,
				percentage = null
			} = battery;

			if (voltage == null)
			{
				log('Updated device %s, to have an unknown battery voltage.', device.id);
			}
			else
			{
				log('Updated device %s, to have battery voltage %d', device.id, voltage);
			}

			if (percentage == null)
			{
				log('Updated device %s, to have an unknown battery percentage', device.id);
			}
			else
			{
				percentage = Math.min(100, Math.max(0, percentage));

				log('Updated device %s, to have battery percentage %d%', device.id, percentage);
			}

			device.battery = { voltage, percentage };
		}

		if (rssi != null)
		{
			device.rssi = rssi;

			log('Updated device %s, to have signal strength of %ddBm.', device.id, rssi);
		}
	}

	async refreshDeviceDisplay (address)
	{
		return this.#updateDeviceDisplay(address, device =>
		{
			return Math.max(0, device.screen);
		});
	}

	async resetDeviceDisplayToPlaylistStart (address)
	{
		return this.#updateDeviceDisplay(address, () => 0);
	}

	async updateDeviceDisplayToNextScreen (address)
	{
		return this.#updateDeviceDisplay(address, device =>
		{
			return device.screen + 1 < device.playlist.length ? device.screen + 1 : 0;
		});
	}

	async updateDeviceDisplayToPrevScreen (address)
	{
		return this.#updateDeviceDisplay(address, device =>
		{
			return device.screen - 1 < 0 ? device.playlist.length - 1 : device.screen - 1;
		});
	}

	async addDeviceLogs (address, logs)
	{
		for (const message of logs)
		{
			log('Log produced by device, with address %s, - %s', address, message);
		}
	}

	async #updateDeviceDisplay (address, calculatePosition)
	{
		const device = this.#devices[address];

		if (!device)
		{
			throw new Error(`Could not update device display. Device with address ${address} does not exist.`);
		}

		device.screen = calculatePosition(device);

		const screen = device.playlist[device.screen];

		// Start rendering.
		device.display = this.#screenRenderer.renderScreen(screen, device.profile);

		device.display.catch(error =>
		{
			log('Display rendering failed for device %s due to an unexpected error. %s', device.id, error);
		});

		return screen;
	}
}
