FROM oven/bun:1.4.5

# Declare the data volume.
VOLUME /data

# Install Chromium and fonts.
RUN apt-get update && apt-get install -y --no-install-recommends \
    chromium \
    fonts-liberation \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# Declare the working directory.
WORKDIR /app

# Enable server logging.
ENV DEBUG="home-trmnl:*"

# Configure the server host.
ENV HT_HOST="0.0.0.0"

# Disable sandbox rendering.
ENV HT_DISABLE_SANDBOX_RENDERING="true"

# Configure the browser executable for Puppeteer.
ENV PUPPETEER_EXECUTABLE_PATH="/usr/bin/chromium"

# Disable Puppeteer browser download.
ENV PUPPETEER_SKIP_DOWNLOAD="true"

# Copy Bun configuration.
COPY package.json .
COPY bun.lock     .
COPY bunfig.toml  .

# Install dependencies.
RUN bun install --frozen-lockfile --production

# Copy application code.
COPY index.js .
COPY src      ./src

# Expose application port.
EXPOSE 1992

# Start the application.
CMD ["bun", "/app/index.js", "/data/config.yaml", "/data/panels"]
