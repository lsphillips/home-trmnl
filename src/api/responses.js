export function respondWithDeviceNotFound ()
{
	return Response.json({
		'status'  : 404,
		'message' : 'Device is not registered.'
	}, {
		status : 404
	});
}

export function respondWithDeviceNotAuthorized ()
{
	return Response.json({
		'status'  : 401,
		'message' : 'Device is not authorized.'
	}, {
		status : 401
	});
}

export function respondWithDeviceSetup (key, {
	id
})
{
	return Response.json({
		'status'      : 200,
		'api_key'     : key,
		'friendly_id' : id,
		'image_url'   : '',
		'message'     : 'Device successfully registered.'
	});
}

export function respondWithDeviceDisplay ({
	device,
	update,
	screen,
	image
})
{
	const hash = Bun.randomUUIDv7();

	return Response.json({
		'status'            : 0,
		'image_url'         : image,
		'image_url_timeout' : device.displayTimeout,
		'filename'          : hash,
		'refresh_rate'      : screen.duration,
		'reset_firmware'    : false,
		'update_firmware'   : update !== null,
		'firmware_url'      : update === null ? '' : update.url,
		'special_function'  : 'none'
	});
}

export function respondWithDeviceLogsReceived ()
{
	return new Response(null, {
		status : 200
	});
}

export function respondWithInvalidDeviceLogs ()
{
	return new Response(null, {
		status : 400
	});
}

export function respondWithDeviceStatus ({
	address,
	firmware,
	battery,
	rssi,
	profile : {
		model
	}
})
{
	return Response.json({
		address,
		model,
		firmware,
		battery,
		rssi
	});
}

export function respondWithDeviceDisplayFailedToRender ()
{
	return new Response(null, {
		status : 500
	});
}

export function respondWithDeviceDisplayImageNotFound ()
{
	return new Response(null, {
		status : 404
	});
}

export function respondWithDeviceDisplayImage ({
	image,
	mimeType
})
{
	return new Response(image, {
		status  : 200,
		headers : {
			'Content-Type' : mimeType
		}
	});
}
