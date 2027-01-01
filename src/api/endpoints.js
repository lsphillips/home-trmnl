import {
	readSetupDeviceRequest,
	readUpdateDeviceDisplayRequest,
	readDeviceDisplayRequest,
	readUpdateDeviceLogsRequest,
	readDeviceStatusRequest
} from './requests.js';
import {
	respondWithDeviceNotFound,
	respondWithDeviceNotAuthorized,
	respondWithDeviceSetup,
	respondWithDeviceDisplay,
	respondWithInvalidDeviceLogs,
	respondWithDeviceLogsReceived,
	respondWithDeviceStatus,
	respondWithDeviceDisplayFailedToRender,
	respondWithDeviceDisplayImageNotFound,
	respondWithDeviceDisplayImage
} from './responses.js';

// - - - - - - - - - - - - - - - - - - - - - - - - - - - -

export function installApiEndpoints (app, {
	deviceManager
})
{
	app.get('/api/setup', async c =>
	{
		const {
			firmware,
			address
		} = readSetupDeviceRequest(c.req.raw);

		const device = await deviceManager.getDevice(address);

		if (!device)
		{
			return respondWithDeviceNotFound();
		}

		const key = await deviceManager.getDeviceKey(address);

		if (!key)
		{
			return respondWithDeviceNotFound();
		}

		await deviceManager.updateDeviceState(address, {
			firmware
		});

		return respondWithDeviceSetup(key, device);
	});

	app.get('/api/display', async c =>
	{
		const {
			firmware,
			battery,
			rssi,
			address,
			key,
			hostname
		} = readUpdateDeviceDisplayRequest(c.req.raw);

		const authorized = await deviceManager.isDeviceAuthorized(address, key);

		if (!authorized)
		{
			return respondWithDeviceNotAuthorized();
		}

		const device = await deviceManager.getDevice(address);

		if (!device)
		{
			return respondWithDeviceNotFound();
		}

		await deviceManager.updateDeviceState(address, {
			firmware,
			rssi,
			battery
		});

		const update = await deviceManager
			.getDeviceUpdate(address);

		const screen = await deviceManager
			.updateDeviceDisplayToNextScreen(address);

		const image = `${hostname}/api/display/image`;

		return respondWithDeviceDisplay({
			device,
			update,
			screen,
			image
		});
	});

	app.get('/api/display/image', async c =>
	{
		const {
			address,
			key
		} = readDeviceDisplayRequest(c.req.raw);

		const authorized = await deviceManager.isDeviceAuthorized(address, key);

		if (!authorized)
		{
			return respondWithDeviceNotAuthorized();
		}

		const device = await deviceManager.getDevice(address);

		if (!device)
		{
			return respondWithDeviceNotFound();
		}

		// Set timeout for request.
		c.env.timeout(c.req.raw, device.displayTimeout);

		let display;

		try
		{
			display = await deviceManager.getDeviceDisplay(address);
		}
		catch
		{
			return respondWithDeviceDisplayFailedToRender();
		}

		if (!display)
		{
			return respondWithDeviceDisplayImageNotFound();
		}

		return respondWithDeviceDisplayImage(display);
	});

	app.post('/api/log', async c =>
	{
		const {
			address,
			key,
			readLogs
		} = readUpdateDeviceLogsRequest(c.req.raw);

		const authorized = await deviceManager.isDeviceAuthorized(address, key);

		if (!authorized)
		{
			return respondWithDeviceNotAuthorized();
		}

		const device = await deviceManager.getDevice(address);

		if (!device)
		{
			return respondWithDeviceNotFound();
		}

		const logs = await readLogs();

		if (!logs)
		{
			return respondWithInvalidDeviceLogs();
		}

		await deviceManager.addDeviceLogs(address, logs);

		return respondWithDeviceLogsReceived();
	});

	app.get('/api/status', async c =>
	{
		const {
			address,
			key
		} = readDeviceStatusRequest(c.req.raw);

		const authorized = await deviceManager.isDeviceAuthorized(address, key);

		if (!authorized)
		{
			return respondWithDeviceNotAuthorized();
		}

		const device = await deviceManager.getDevice(address);

		if (!device)
		{
			return respondWithDeviceNotFound();
		}

		return respondWithDeviceStatus(device);
	});
}
