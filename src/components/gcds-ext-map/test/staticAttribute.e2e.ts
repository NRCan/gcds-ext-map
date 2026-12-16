import { test, expect } from '@playwright/test';

test.describe('Adding Static Attribute to gcds-ext-map', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/test/gcds-ext-map/staticAttribute.html', { waitUntil: 'networkidle' });
    
    // Wait for the gcds-ext-map component to be hydrated and ready
    const map = await page.locator('gcds-ext-map');
    await expect(map).toHaveClass('hydrated', { timeout: 10000 });
    await page.waitForTimeout(500); // Additional wait to ensure map is fully initialized
    
  });

  test('Setting Static Attribute to gcds-ext-map', async ({ page }) => {
    // Setting static attribute in the gcds-ext-map tag
    await page.$eval('body > gcds-ext-map', (viewer: any) => (viewer.static = true));
    await page.waitForTimeout(250);
    let attribute = await page.$eval('body > gcds-ext-map', (viewer) =>
      viewer.hasAttribute('static')
    );
    expect(attribute).toEqual(true);

    // Verify panning, zooming, etc. are disabled
    let drag = await page.$eval(
      'body > gcds-ext-map',
      (viewer: any) => viewer._map.dragging._enabled
    );
    let touchZoom = await page.$eval(
      'body > gcds-ext-map',
      (viewer: any) => viewer._map.touchZoom._enabled
    );
    let doubleClickZoom = await page.$eval(
      'body > gcds-ext-map',
      (viewer: any) => viewer._map.doubleClickZoom._enabled
    );
    let scrollWheelZoom = await page.$eval(
      'body > gcds-ext-map',
      (viewer: any) => viewer._map.scrollWheelZoom._enabled
    );
    let boxZoom = await page.$eval(
      'body > gcds-ext-map',
      (viewer: any) => viewer._map.boxZoom._enabled
    );
    let keyboard = await page.$eval(
      'body > gcds-ext-map',
      (viewer: any) => viewer._map.keyboard._enabled
    );
    let zoomControl = await page.$eval(
      'body > gcds-ext-map',
      (viewer: any) => viewer._zoomControl && viewer._zoomControl._disabled
    );

    expect(drag).toEqual(false);
    expect(touchZoom).toEqual(false);
    expect(doubleClickZoom).toEqual(false);
    expect(scrollWheelZoom).toEqual(false);
    expect(boxZoom).toEqual(false);
    expect(keyboard).toEqual(false);
    expect(zoomControl).toEqual(true);
  });

  test('Removing Static Attribute', async ({ page }) => {
    // First enable static mode
    await page.$eval('body > gcds-ext-map', (viewer: any) => (viewer.static = true));
    await page.waitForTimeout(100);
    // Then remove it
    await page.$eval(
      'body > gcds-ext-map',
      (viewer: any) => (viewer.static = false)
    );
    await page.waitForTimeout(100);
    let attribute = await page.$eval('body > gcds-ext-map', (viewer) =>
      viewer.hasAttribute('static')
    );
    expect(attribute).toEqual(false);

    // Verify panning, zooming, etc. are enabled
    let drag = await page.$eval(
      'body > gcds-ext-map',
      (viewer: any) => viewer._map.dragging._enabled
    );
    let touchZoom = await page.$eval(
      'body > gcds-ext-map',
      (viewer: any) => viewer._map.touchZoom._enabled
    );
    let doubleClickZoom = await page.$eval(
      'body > gcds-ext-map',
      (viewer: any) => viewer._map.doubleClickZoom._enabled
    );
    let scrollWheelZoom = await page.$eval(
      'body > gcds-ext-map',
      (viewer: any) => viewer._map.scrollWheelZoom._enabled
    );
    let boxZoom = await page.$eval(
      'body > gcds-ext-map',
      (viewer: any) => viewer._map.boxZoom._enabled
    );
    let keyboard = await page.$eval(
      'body > gcds-ext-map',
      (viewer: any) => viewer._map.keyboard._enabled
    );
    let zoomControl = await page.$eval(
      'body > gcds-ext-map',
      (viewer: any) => viewer._zoomControl && viewer._zoomControl._disabled
    );

    expect(drag).toEqual(true);
    expect(touchZoom).toEqual(true);
    expect(doubleClickZoom).toEqual(true);
    expect(scrollWheelZoom).toEqual(true);
    expect(boxZoom).toEqual(true);
    expect(keyboard).toEqual(true);
    expect(zoomControl).toEqual(false);
  });

  test('Static attribute via HTML attribute', async ({ page }) => {
    // Test setting the static attribute via HTML setAttribute
    await page.$eval('body > gcds-ext-map', (viewer) => viewer.setAttribute('static', ''));
    
    let hasAttribute = await page.$eval('body > gcds-ext-map', (viewer) =>
      viewer.hasAttribute('static')
    );
    let propertyValue = await page.$eval('body > gcds-ext-map', (viewer: any) => viewer.static);
    
    expect(hasAttribute).toEqual(true);
    expect(propertyValue).toEqual(true);

    // Verify interactions are disabled
    let drag = await page.$eval(
      'body > gcds-ext-map',
      (viewer: any) => viewer._map.dragging._enabled
    );
    expect(drag).toEqual(false);

    // Remove attribute
    await page.$eval('body > gcds-ext-map', (viewer) => viewer.removeAttribute('static'));
    
    hasAttribute = await page.$eval('body > gcds-ext-map', (viewer) =>
      viewer.hasAttribute('static')
    );
    propertyValue = await page.$eval('body > gcds-ext-map', (viewer: any) => viewer.static);
    
    expect(hasAttribute).toEqual(false);
    expect(propertyValue).toEqual(false);

    // Verify interactions are enabled
    drag = await page.$eval(
      'body > gcds-ext-map',
      (viewer: any) => viewer._map.dragging._enabled
    );
    expect(drag).toEqual(true);
  });

  test('A static map is not static while fullscreen, and is static again afterwards', async ({
    page
  }) => {
    const viewer = page.locator('body > gcds-ext-map');
    const button = viewer.getByTestId('fullscreen-control').getByRole('button');
    // Fullscreen has settled, and the viewer handled it, once the button's
    // title says so (document.fullscreenElement changes a frame earlier).
    const expectFullscreen = async (on: boolean) => {
      await expect
        .poll(() => viewer.evaluate((v) => document.fullscreenElement === v))
        .toBe(on);
      await expect(button).toHaveAttribute(
        'title',
        on ? 'Exit fullscreen' : 'View fullscreen'
      );
    };
    const dragging = () =>
      viewer.evaluate((v: any) => v._map.dragging._enabled);
    const zoomDisabled = () =>
      viewer.evaluate((v: any) => v._zoomControl && v._zoomControl._disabled);

    await viewer.evaluate((v: any) => (v.static = true));
    await expect(viewer).toHaveAttribute('static');
    await button.click();
    await expectFullscreen(true);
    await expect(viewer).not.toHaveAttribute('static');
    expect(await viewer.evaluate((v: any) => v.static)).toEqual(false);
    expect(await dragging()).toEqual(true);
    expect(await zoomDisabled()).toEqual(false);

    await button.click();
    await expectFullscreen(false);
    await expect(viewer).toHaveAttribute('static');
    expect(await viewer.evaluate((v: any) => v.static)).toEqual(true);
    expect(await dragging()).toEqual(false);
    expect(await zoomDisabled()).toEqual(true);
  });
});