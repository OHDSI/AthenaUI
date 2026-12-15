# AthenaUI Front-end
AthenaUI front-end application is the single page web application built via React UI library. 
It is shipped inside the [Athena API](https://github.com/OHDSI/Athena) Jar archive, which compiles
this application from source at build time.

# Build Web Applications

### Get sources

Checkout [AthenaUI repository](https://github.com/OHDSI/AthenaUI.git): 
```
git clone https://github.com/OHDSI/AthenaUI.git 
```

### Install npm packages

Use Node.js 24 to match the Athena Maven build. Install from the lockfile
so the development server and the webpack error renderer use the tested versions.

```
cd AthenaUI
npm ci
```

### Build

In order to assemble AthenaUI web application please run:
```
npm run build
```
The compiled application is written to `dist/`.

### Serving public assets from a CDN

The default build works at the application origin. The production HTML
includes SHA-384 integrity values for the script preload and stylesheet.
Check them after building with `node --test helpers/staticAssets.test.js`.

A reverse proxy can point the preload, stylesheet, font preloads and
favicon at a dedicated HTTPS origin. Use anonymous CORS for the script
and stylesheet. A deployment that bootstraps the application should load
the exact preloaded script URL with its integrity value and retain the
original local script path for retry. The entry script determines the
origin for icons, and CSS font URLs resolve against the stylesheet.
Keep the HTML, browser checks, authentication, API and downloads on the
application origin. No CDN host is compiled into the bundle.

### Package into the Athena Jar

The Jar is built from the [Athena](https://github.com/OHDSI/Athena) repository, which checks this
application out as the `ui` submodule and builds it from source. There is no separate artifact to
publish from here:
```
cd Athena
mvn clean package
```
To package a different checkout of this repository instead of the pinned submodule:
```
mvn clean package -Dathena.ui.dir=/path/to/AthenaUI
```


# Development guide

### Run in development mode

In order to start web app please start [Athena API](https://github.com/OHDSI/Athena) backend and execute following command:
```
npm run start
```
Webpack dev server should start at [localhost:3000](http://localhost:3000)
