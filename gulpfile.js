'use strict'

const { src, dest } = require('gulp')
const gulp = require('gulp')
const autoprefixer = require('gulp-autoprefixer')
const cssbeautify = require('gulp-cssbeautify')
const removeComments = require('gulp-strip-css-comments')
const rename = require('gulp-rename')
const sass = require('gulp-sass')(require('sass'))
const cssnano = require('gulp-cssnano')
const uglify = require('gulp-uglify')
const plumber = require('gulp-plumber')
const panini = require('panini')
const del = require('del')
const notify = require('gulp-notify')
const webpack = require('webpack')
const webpackStream = require('webpack-stream')
const browserSync = require('browser-sync').create()
const svgSprite = require('gulp-svg-sprite')
const svgo = require('gulp-svgo')
const cheerio = require('gulp-cheerio')
const through = require('through2')
const fs = require('fs')
const path = require('path')

/* Paths */
const srcPath = 'src/'
const distPath = 'dist/'

// НАСТРОЙКИ ПУТЕЙ ДЛЯ HTML И SCSS
const htmlWatchPath = srcPath + 'partials/*.html' // Папка для отслеживания HTML
const scssOutputPath = srcPath + 'assets/scss/' // Папка для сохранения SCSS

const paths = {
	build: {
		html: distPath,
		js: distPath + 'assets/js/',
		css: distPath + 'assets/css/',
		images: distPath + 'assets/images/',
		fonts: distPath + 'assets/fonts/',
		svg: distPath + 'assets/svg/',
	},
	src: {
		html: srcPath + '*.html',
		js: srcPath + 'assets/js/*.js',
		css: srcPath + 'assets/scss/*.scss',
		images: srcPath + 'assets/images/**/*.{jpg,png,svg,gif,ico,webp,webmanifest,xml,json}',
		fonts: srcPath + 'assets/fonts/**/*.{eot,woff,woff2,ttf,svg}',
		svg: srcPath + 'assets/svg/*.svg',
	},
	watch: {
		html: htmlWatchPath, // Используем новую папку для отслеживания HTML
		js: srcPath + 'assets/js/**/*.js',
		css: srcPath + 'assets/scss/**/*.scss',
		images: srcPath + 'assets/images/**/*.{jpg,png,svg,gif,ico,webp,webmanifest,xml,json}',
		fonts: srcPath + 'assets/fonts/**/*.{eot,woff,woff2,ttf,svg}',
		svg: srcPath + 'assets/svg/*.svg',
	},
	clean: './' + distPath + '**/*', // Удаляем только содержимое dist
}

/* Tasks */

// Функция создания SCSS-файла
function createScssFile(htmlPath) {
	const fileName = path.basename(htmlPath, path.extname(htmlPath))
	const scssFileName = `_${fileName}.scss` // добавляем префикс _
	const scssPath = path.join(scssOutputPath, scssFileName)

	if (fs.existsSync(scssPath)) {
		console.log(`SCSS-файл уже существует: ${scssPath}`)
		return
	}

	const content = `@use 'variables' as *;`

	if (!fs.existsSync(scssOutputPath)) {
		fs.mkdirSync(scssOutputPath, { recursive: true })
	}

	fs.writeFileSync(scssPath, content)
	console.log(`Создан файл: ${scssPath}`)
}
function processExistingHtml(cb) {
	if (!fs.existsSync(path.dirname(htmlWatchPath))) {
		console.log('Папка для HTML не существует')
		return cb()
	}
	const htmlFiles = fs.readdirSync(path.dirname(htmlWatchPath)).filter(file => path.extname(file) === '.html' && !file.startsWith('_'))
	htmlFiles.forEach(file => {
		createScssFile(path.join(path.dirname(htmlWatchPath), file))
	})
	cb()
}

function watchNewHtml() {
	return gulp.watch(htmlWatchPath, file => {
		if (file.type === 'added' && path.extname(file.path) === '.html') {
			createScssFile(file.path)
		}
	})
}

// Задача: удалить только CSS кроме style.min.css
function clean() {
	return del([paths.build.css + '**/*.css', '!' + paths.build.css + 'style.min.css'])
}

// Задача: полная очистка dist
function cleanAll() {
	return del([paths.clean])
}

function serve() {
	browserSync.init({
		server: {
			baseDir: './' + distPath,
		},
	})
}

function html(cb) {
	panini.refresh()
	return src(paths.src.html, { base: srcPath })
		.pipe(plumber())
		.pipe(
			panini({
				root: srcPath,
				layouts: srcPath + 'layouts/',
				partials: srcPath + 'partials/',
				helpers: srcPath + 'helpers/',
				data: srcPath + 'data/',
			})
		)
		.pipe(dest(paths.build.html))
		.pipe(browserSync.reload({ stream: true }))
	cb()
}

function css(cb) {
	if (!fs.existsSync(paths.build.css)) {
		fs.mkdirSync(paths.build.css, { recursive: true })
	}
	return src(paths.src.css, { base: srcPath + 'assets/scss/' })
		.pipe(
			plumber({
				errorHandler: function (err) {
					notify.onError({
						title: 'SCSS Error',
						message: 'Error: <%= error.message %>',
					})(err)
					this.emit('end')
				},
			})
		)
		.pipe(
			sass({
				includePaths: './node_modules/',
			})
		)
		.pipe(
			autoprefixer({
				cascade: true,
			})
		)
		.pipe(cssbeautify())
		.pipe(dest(paths.build.css))
		.pipe(
			cssnano({
				zindex: false,
				discardComments: {
					removeAll: true,
				},
			})
		)
		.pipe(removeComments())
		.pipe(
			rename({
				suffix: '.min',
				extname: '.css',
			})
		)
		.pipe(dest(paths.build.css))
		.pipe(browserSync.reload({ stream: true }))
	cb()
}

function sprite() {
	if (!fs.existsSync(paths.build.svg)) {
		fs.mkdirSync(paths.build.svg, { recursive: true })
	}
	const config = {
		mode: {
			symbol: {
				inline: true,
				dest: '.',
				sprite: 'sprite.svg',
				example: false,
			},
		},
		shape: {
			id: {
				generator: 'icon-%s',
			},
			transform: [
				{
					svgo: {
						plugins: [
							{ name: 'removeTitle', active: true },
							{ name: 'removeDesc', active: true },
							{ name: 'removeUselessDefs', active: true },
							{ name: 'removeViewBox', active: false },
						],
					},
				},
			],
		},
		svg: {
			xmlDeclaration: false,
			doctypeDeclaration: false,
		},
	}
	return src(paths.src.svg)
		.pipe(
			plumber({
				errorHandler: function (err) {
					notify.onError({
						title: 'SVG Sprite Error',
						message: 'Error: <%= error.message %>',
					})(err)
					this.emit('end')
				},
			})
		)
		.pipe(svgSprite(config))
		.pipe(dest(paths.build.svg))
		.pipe(browserSync.reload({ stream: true }))
}

function cssWatch(cb) {
	if (!fs.existsSync(paths.build.css)) {
		fs.mkdirSync(paths.build.css, { recursive: true })
	}
	return src(paths.src.css, { base: srcPath + 'assets/scss/' })
		.pipe(
			plumber({
				errorHandler: function (err) {
					notify.onError({
						title: 'SCSS Error',
						message: 'Error: <%= error.message %>',
					})(err)
					this.emit('end')
				},
			})
		)
		.pipe(
			sass({
				includePaths: './node_modules/',
			})
		)
		.pipe(
			rename({
				suffix: '.min',
				extname: '.css',
			})
		)
		.pipe(dest(paths.build.css))
		.pipe(browserSync.reload({ stream: true }))
	cb()
}

function js(cb) {
	if (!fs.existsSync(paths.build.js)) {
		fs.mkdirSync(paths.build.js, { recursive: true })
	}
	return src(paths.src.js, { base: srcPath + 'assets/js/' })
		.pipe(
			plumber({
				errorHandler: function (err) {
					notify.onError({
						title: 'JS Error',
						message: 'Error: <%= error.message %>',
					})(err)
					this.emit('end')
				},
			})
		)
		.pipe(
			webpackStream({
				mode: 'production',
				output: {
					filename: 'app.js',
				},
			})
		)
		.pipe(dest(paths.build.js))
		.pipe(browserSync.reload({ stream: true }))
	cb()
}

function jsWatch(cb) {
	if (!fs.existsSync(paths.build.js)) {
		fs.mkdirSync(paths.build.js, { recursive: true })
	}
	return src(paths.src.js, { base: srcPath + 'assets/js/' })
		.pipe(
			plumber({
				errorHandler: function (err) {
					notify.onError({
						title: 'JS Error',
						message: 'Error: <%= error.message %>',
					})(err)
					this.emit('end')
				},
			})
		)
		.pipe(
			webpackStream({
				mode: 'development',
				output: {
					filename: 'app.js',
				},
			})
		)
		.pipe(dest(paths.build.js))
		.pipe(browserSync.reload({ stream: true }))
	cb()
}

function images(cb) {
	if (!fs.existsSync(paths.build.images)) {
		fs.mkdirSync(paths.build.images, { recursive: true })
	}
	return src(paths.src.images)
		.pipe(dest(paths.build.images))
		.pipe(browserSync.reload({ stream: true }))
	cb()
}

function fonts(cb) {
	if (!fs.existsSync(paths.build.fonts)) {
		fs.mkdirSync(paths.build.fonts, { recursive: true })
	}
	return src(paths.src.fonts)
		.pipe(dest(paths.build.fonts))
		.pipe(browserSync.reload({ stream: true }))
	cb()
}

function watchFiles() {
	gulp.watch([paths.watch.html], html)
	gulp.watch([paths.watch.css], cssWatch)
	gulp.watch([paths.watch.js], jsWatch)
	gulp.watch([paths.watch.images], images)
	gulp.watch([paths.watch.fonts], fonts)
	gulp.watch([paths.watch.svg], gulp.series(sprite, html))
}

const build = gulp.series(cleanAll, gulp.parallel(html, css, js, images, fonts, sprite))
const watch = gulp.parallel(build, watchFiles, serve, processExistingHtml, watchNewHtml)

/* Exports Tasks */
exports.html = html
exports.css = css
exports.js = js
exports.images = images
exports.fonts = fonts
exports.sprite = sprite
exports.build = build
exports.watch = watch

exports.clean = clean // чистит только CSS кроме style.min.css
exports.cleanAll = cleanAll // чистит весь dist

exports.default = watch
