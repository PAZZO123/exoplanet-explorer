'use strict';

const gulp = require('gulp');
const changed = require('gulp-changed');
const autoprefixer = require('gulp-autoprefixer');
const cleanCSS = require('gulp-clean-css');
const imagemin = require('gulp-imagemin');
const gulpIf = require('gulp-if');
const htmlmin = require('gulp-htmlmin');
const uglify = require('gulp-uglify');
const rename = require('gulp-rename');
const useref = require('gulp-useref');
const gulpSize = require('gulp-size');
const del = require('del');
const browserSync = require('browser-sync').create();
const merge = require('merge-stream');
const path = require('path');
const historyApiFallback = require('connect-history-api-fallback');
const fs = require('fs');
const glob = require('glob');
const crypto = require('crypto');

// ✅ Browser support list for autoprefixer
const AUTOPREFIXER_BROWSERS = [
  'last 2 versions',
  'ie >= 11',
  'ios >= 10',
  'android >= 5'
];

// ✅ Styles task (modernized)
function styleTask(stylesPath, srcs) {
  return gulp.src(srcs.map(src => path.join('app', stylesPath, src)))
    .pipe(changed(`.tmp/${stylesPath}`, { extension: '.css' }))
    .pipe(autoprefixer({ overrideBrowserslist: AUTOPREFIXER_BROWSERS }))
    .pipe(gulp.dest(`.tmp/${stylesPath}`))
    .pipe(cleanCSS())
    .pipe(gulp.dest(`dist/${stylesPath}`))
    .pipe(gulpSize({ title: stylesPath, showFiles: true }));
}

function styles() {
  return styleTask('styles', ['**/*.css']);
}

function elements() {
  return styleTask('elements', ['**/*.css']);
}

// ✅ Images optimization
function images() {
  return gulp.src('app/images/**/*')
    .pipe(imagemin({ progressive: true, interlaced: true }))
    .pipe(gulp.dest('dist/images'))
    .pipe(gulpSize({ title: 'images' }));
}

// ✅ Copy essential files
function copy() {
  const app = gulp.src([
    'app/*',
    '!app/test',
    '!app/cache-config.json'
  ], { dot: true }).pipe(gulp.dest('dist'));

  const bower = gulp.src(['bower_components/**/*'])
    .pipe(gulp.dest('dist/bower_components'));

  const data = gulp.src(['app/data/**/*'])
    .pipe(gulp.dest('dist/data'));

  const elements = gulp.src(['app/elements/**/*.html'])
    .pipe(gulp.dest('dist/elements'));

  return merge(app, bower, elements, data)
    .pipe(gulpSize({ title: 'copy' }));
}

// ✅ Fonts
function fonts() {
  return gulp.src(['app/fonts/**'])
    .pipe(gulp.dest('dist/fonts'))
    .pipe(gulpSize({ title: 'fonts' }));
}

// ✅ HTML build pipeline
function html() {
  return gulp.src(['app/**/*.html', '!app/{elements,test}/**/*.html'])
    .pipe(useref({ searchPath: ['.tmp', 'app', 'dist'] }))
    .pipe(gulpIf('*.js', uglify()))
    .pipe(gulpIf('*.css', cleanCSS()))
    .pipe(gulpIf('*.html', htmlmin({
      collapseWhitespace: true,
      removeComments: true
    })))
    .pipe(gulp.dest('dist'))
    .pipe(gulpSize({ title: 'html' }));
}

// ✅ Clean
function clean() {
  return del(['.tmp', 'dist']);
}

// ✅ Serve for development
function serve() {
  browserSync.init({
    port: 5000,
    notify: false,
    logPrefix: 'PSK',
    server: {
      baseDir: ['.tmp', 'app'],
      middleware: [historyApiFallback()],
      routes: { '/bower_components': 'bower_components' }
    }
  });

  gulp.watch(['app/**/*.html']).on('change', browserSync.reload);
  gulp.watch(['app/styles/**/*.css'], gulp.series(styles, browserSync.reload));
  gulp.watch(['app/elements/**/*.css'], gulp.series(elements, browserSync.reload));
  gulp.watch(['app/images/**/*']).on('change', browserSync.reload);
}

// ✅ Serve built version
function serveDist() {
  browserSync.init({
    port: 5001,
    notify: false,
    logPrefix: 'PSK',
    server: 'dist',
    middleware: [historyApiFallback()]
  });
}

// ✅ Build task
const build = gulp.series(
  clean,
  gulp.parallel(copy, styles, elements, images, fonts, html)
);

// ✅ Exports
exports.clean = clean;
exports.styles = styles;
exports.elements = elements;
exports.images = images;
exports.copy = copy;
exports.fonts = fonts;
exports.html = html;
exports.serve = gulp.series(gulp.parallel(styles, elements, images), serve);
exports['serve:dist'] = gulp.series(build, serveDist);
exports.default = build;
