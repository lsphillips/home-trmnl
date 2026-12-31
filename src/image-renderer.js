import sharp from 'sharp';

// - - - - - - - - - - - - - - - - - - - - - - - - - - - -

function encode (data, channels, {
	width,
	height,
	rotation,
	mimeType,
	colors,
	colorCount
})
{
	const image = sharp(data, {
		raw : {
			width,
			height,
			channels
		}
	})
		.rotate(-rotation);

	if (channels === 1)
	{
		image.toColourspace('b-w');
	}

	switch (mimeType)
    {
        case 'image/png' :

			const options = {
				compressionLevel : 9,
				dither           : 0,
				palette          : colors.length > 0
			};

			if (colorCount)
			{
				options.colors = colorCount;
			}

			return image.png(options).toBuffer();

        case 'image/webp' :

			return image.webp({
				lossless : true
			}).toBuffer();

        default :
			throw new Error(`Could not render image, MIME type ${mimeType} is not supported.`);
	}
}

function dither (data, width, channels, quantize)
{
	const pixels = new Float32Array(data);

	function addError (index, error)
	{
		pixels[index] = Math.min(
			255, Math.max(0, pixels[index] + error)
		);
	}

	const stride = width * channels;

	for (let i = 0; i < data.length; i += channels)
	{
		quantize(pixels, i, data);

		const offset = i % stride;
		const right  = offset + channels < stride;

		for (let j = i; j < i + channels; j++)
		{
			const error = (pixels[j] - data[j]) / 16;

			if (right)
			{
				addError(j + channels, error * 7);
			}

			if (j + stride < data.length)
			{
				if (offset > 0)
				{
					addError(j + stride - channels, error * 3);
				}

				addError(j + stride, error * 5);

				if (right)
				{
					addError(j + stride + channels, error);
				}
			}
		}
	}
}

// - - - - - - - - - - - - - - - - - - - - - - - - - - - -

export class ImageRenderer
{
	async render (source, profile)
	{
		const buffer = sharp(source)
			.flatten({
				background : 'white'
			})
			.resize(profile.width, profile.height, {
				fit : 'cover'
			});

		// Indexed.
		if (profile.colors.length)
		{
			return await this.#renderIndexed(buffer, profile);
		}

		// Grayscale.
		if (profile.colorCount != null)
		{
			return await this.#renderGrayscale(buffer, profile);
		}

		return await this.#renderRgb(buffer, profile);
	}

	async #renderIndexed (source, profile)
	{
		const {
			data, info : { channels }
		 } = await source
			.toColourspace('srgb')
			.raw()
			.toBuffer({
				resolveWithObject : true
			});

		dither(data, profile.width, channels, (pixels, index, output) =>
		{
			let nearest, minimumDistance = Infinity;

			for (const color of profile.colors)
			{
				const r = pixels[index + 0] - color[0];
				const g = pixels[index + 1] - color[1];
				const b = pixels[index + 2] - color[2];

				const distance = (r * r) + (g * g) + (b * b);

				if (distance < minimumDistance)
				{
					minimumDistance = distance;
					nearest         = color;
				}
			}

			output.set(nearest, index);
		});

		return encode(data, channels, profile);
	}

	async #renderGrayscale (source, profile)
	{
		const {
			data, info : { channels }
		} = await source
			.greyscale()
			.raw()
			.toBuffer({
				resolveWithObject : true
			});

		if (profile.colorCount < 256)
		{
			const delta = 255 / (profile.colorCount - 1);

			dither(data, profile.width, channels, (pixels, index, output) =>
			{
				output[index] = Math.round(
					Math.round(pixels[index] / delta) * delta
				);
			});
		}

		return encode(data, channels, profile);
	}

	async #renderRgb (source, profile)
	{
		const {
			data, info : { channels }
		} = await source
			.toColourspace('srgb')
			.raw()
			.toBuffer({
				resolveWithObject : true
			});

		return encode(data, channels, profile);
	}
}
