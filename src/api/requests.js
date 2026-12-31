const AddressHeader           = 'id';
const KeyHeader               = 'access-token';
const FirmwareHeader          = 'fw-version';
const BatteryVoltageHeader    = 'battery-voltage';
const BatteryPercentageHeader = 'percent-charged';
const RssiHeader              = 'rssi';

// - - - - - - - - - - - - - - - - - - - - - - - - - - - -

function createLogReader (request)
{
	return async () =>
	{
		let body;

		try
		{
			body = await request.json();
		}
		catch
		{
			return null;
		}

		return Array.isArray(body?.logs) ? body.logs : null;
	};
}

function readNumberHeader (headers, key, negativeIsAbsent = false)
{
	const header = headers.get(key);

	if (
		!header?.trim()
	)
	{
		return null;
	}

	const number = Number(header);

	if (
		!Number.isFinite(number) || (negativeIsAbsent && number < 0)
	)
	{
		return null;
	}

	return number;
}

// - - - - - - - - - - - - - - - - - - - - - - - - - - - -

export function readSetupDeviceRequest ({
	headers
})
{
	return {
		firmware : headers.get(FirmwareHeader),
		address  : headers.get(AddressHeader)
	};
}

export function readUpdateDeviceDisplayRequest ({
	headers,
	url
})
{
	return {
		address           : headers.get(AddressHeader),
		key               : headers.get(KeyHeader),
		firmware          : headers.get(FirmwareHeader),
		battery           : {
			percentage : readNumberHeader(headers, BatteryPercentageHeader, true),
			voltage    : readNumberHeader(headers, BatteryVoltageHeader, true),
		},
		rssi              : readNumberHeader(headers, RssiHeader),
		hostname          : new URL(url).origin
	};
}

export function readDeviceDisplayRequest ({
	headers
})
{
	return {
		address : headers.get(AddressHeader),
		key     : headers.get(KeyHeader)
	};
}

export function readUpdateDeviceLogsRequest (request)
{
	const {
		headers
	} = request;

	return {
		address  : headers.get(AddressHeader),
		key      : headers.get(KeyHeader),
		readLogs : createLogReader(request)
	};
}

export function readDeviceStatusRequest ({
	headers
})
{
	return {
		address : headers.get(AddressHeader),
		key     : headers.get(KeyHeader)
	};
}
