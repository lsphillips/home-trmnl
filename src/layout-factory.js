function P1Full (p1)
{
	return `<div class="view view--full">
		${ p1 }
	</div>`;
}

function P2L1xR1 (p1, p2)
{
	return `<div class="mashup mashup--1Lx1R">
		<div class="view view--half_vertical">
			${ p1 }
		</div>
		<div class="view view--half_vertical">
			${ p2 }
		</div>
	</div>`;
}

function P2T1xB1 (p1, p2)
{
	return `<div class="mashup mashup--1Tx1B">
		<div class="view view--half_horizontal">
			${ p1 }
		</div>
		<div class="view view--half_horizontal">
			${ p2 }
		</div>
	</div>`;
}

function P3L1xR2 (p1, p2, p3)
{
	return `<div class="mashup mashup--1Lx2R">
		<div class="view view--half_vertical">
			${ p1 }
		</div>
		<div class="view view--quadrant">
			${ p2 }
		</div>
		<div class="view view--quadrant">
			${ p3 }
		</div>
	</div>`;
}

function P3L2xR1 (p1, p2, p3)
{
	return `<div class="mashup mashup--2Lx1R">
		<div class="view view--quadrant">
			${ p1 }
		</div>
		<div class="view view--quadrant">
			${ p2 }
		</div>
		<div class="view view--half_vertical">
			${ p3 }
		</div>
	</div>`;
}

function P4Grid (p1, p2, p3, p4)
{
	return `<div class="mashup mashup--2x2">
		${ [p1, p2, p3, p4].reduce((html, panel) => html + `<div class="view view--quadrant">
			${ panel }
		</div>`, '') }
	</div>`;
}

// - - - - - - - - - - - - - - - - - - - - - - - - - - - -

const Layouts = {
	P1Full,
	P2L1xR1,
	P2T1xB1,
	P3L1xR2,
	P3L2xR1,
	P4Grid
};

// - - - - - - - - - - - - - - - - - - - - - - - - - - - -

export class LayoutFactory
{
	getSupportedLayouts ()
	{
		return Object.keys(Layouts).map(name => ({
			name, panels : Layouts[name].length
		}));
	}

	getLayout (name, {
		styles,
		orientation
	})
	{
		const layout = Layouts[name];

		return panels => `<!DOCTYPE>
			<html>
				<head>
					<meta charset="utf-8" />
					<meta name="viewport" content="width=device-width, initial-scale=1" />
					<link rel="stylesheet" href="https://trmnl.com/css/latest/plugins.css" />
				</head>
				<body class="environment trmnl">
					<div class="screen ${ styles.join(' ') } screen--${ orientation } home-trmnl-screen">
						${ layout(...panels) }
					</div>
				</body>
				<script src="https://trmnl.com/js/latest/plugins.js"></script>
			</html>`;
	}
}
