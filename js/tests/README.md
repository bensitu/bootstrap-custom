# Bootstrap 4.6.2 plugin regression tests

Bootstrap Custom uses the upstream plugin suite to check compatibility. Extension-specific browser tests live in [build/custom-breakpoints](../../build/custom-breakpoints).

The bundle and integration tests use Bootstrap 4.6.2 from npm. Plugin coverage uses the local sources in `js/src`.

## Running the tests

Run `npm ci` and the following commands from the repository root.

* For [Karma](https://karma-runner.github.io/), run `npm run js-compile-plugins-coverage` followed by `npm run js-test`.
* To run the [QUnit](https://qunitjs.com/) suite with the plugins in `js/dist`, open [index.html](index.html) in a browser.
* For the [integration example](integration/index.html), run `npm run js-test-integration` to generate `js/coverage/bundle.js` before opening the page.
* Open the pages in [visual/](visual/) to check local plugins with Bootstrap CSS from npm.

## How do I add a new unit test?

1. Locate and open the file dedicated to the plugin which you need to add tests to (`unit/<plugin-name>.js`).
2. Review the [QUnit API Documentation](https://api.qunitjs.com/) and use the existing tests as references for how to structure your new tests.
3. Write the necessary unit test(s) for the new or revised functionality.
4. Run `npm run js-test` to see the results of your newly-added test(s).

**Note:** Your new unit tests should fail before your changes are applied to the plugin, and should pass after your changes are applied to the plugin.

## What should a unit test look like?

* Each test should have a unique name clearly stating what unit is being tested.
* Each test should test only one unit per test, although one test can include several assertions. Create multiple tests for multiple units of functionality.
* Each test should begin with [`assert.expect`](https://api.qunitjs.com/assert/expect/) to ensure that the expected assertions are run.

## Code coverage

The coverage run enforces 90% statements, 86% branches, 89% functions and 90% lines. Inspect `js/coverage/lcov-report/index.html` after the test run.

### Example tests

These examples use [Sinon](https://sinonjs.org/) and the plugin aliases set up by the alert and tooltip test modules.

```js
// Synchronous test
QUnit.test('clicking the close button hides the alert', function (assert) {
  assert.expect(1)
  var templateHTML = '<div class="alert alert-danger fade show">' +
        '<button type="button" class="close" data-dismiss="alert" aria-label="Close">×</button>' +
        '<p><strong>Saved.</strong></p>' +
        '</div>'
  var $alert = $(templateHTML).appendTo('#qunit-fixture').bootstrapAlert()

  $alert.find('.close').trigger('click')

  assert.strictEqual($alert.hasClass('show'), false, 'remove .show class on .close click')
})

// Asynchronous test
QUnit.test('showing a tooltip triggers shown.bs.tooltip', function (assert) {
  assert.expect(2)
  var done = assert.async()

  var $tooltip = $('<div title="tooltip title"></div>').bootstrapTooltip()
  var tooltipInstance = $tooltip.data('bs.tooltip')
  var spyShow = sinon.spy(tooltipInstance, 'show')

  $tooltip.appendTo('#qunit-fixture')
    .one('shown.bs.tooltip', function (event) {
      assert.strictEqual(event.target, $tooltip[0], 'event fired on the trigger')
      assert.ok(spyShow.called, 'show called')
      done()
    })
    .bootstrapTooltip('show')
})
```
