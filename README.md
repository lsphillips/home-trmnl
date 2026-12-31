# Home TRMNL

> [!IMPORTANT]
> This is still a tinkerer's project, still in its infancy and being developed primarily for my needs. Use at your own risk.

A home-made [TRMNL](https://usetrmnl.com/) server that is solely driven by a single configuration file.

## Local Development

> [!NOTE]
> You will need [Bun](https://bun.com/) v1.4.2 (or higher) and [Docker](https://docs.docker.com/) installed.

### Running

First create a data directory using the `config.example.yaml` file included in this project:

``` bash
mkdir example && cp config.example.yaml example/config.yaml
```

Then ensure that logs are enabled (the server uses the `debug` library):

``` bash
export DEBUG=home-trmnl:*
```

Now you are ready to start the server that will be running on port `1992`:

``` bash
bun index.js ./example/config.yaml ./example/panels
```

> [!TIP]
> You can set the `HT_HOST` environment variable if you want to run the server on an alternative host. By default it runs on `localhost`.

### Code Quality

To perform code quality checks, powered by `oxlint`, run this command:

``` bash
bun run lint
```

### Building

To build a Docker image, run this command:

``` bash
docker build -t home-trmnl-server .
```
