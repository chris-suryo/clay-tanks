import * as T from 'three'
export const width = 35.6,
  height = (width * 9) / 16,
  tilt = (65 * Math.PI) / 180,
  sin = Math.sin(tilt),
  cos = Math.cos(tilt),
  aimPlane = 0.78
export const camera = new T.OrthographicCamera(
  -width / 2,
  width / 2,
  height / 2,
  -height / 2,
  0.1,
  70,
)
camera.position.set(0, 22 * sin, 22 * cos)
camera.lookAt(0, 0, 0)
export const menuCam = new T.OrthographicCamera(-9, 9, 5.0625, -5.0625, 0.1, 70)
menuCam.position.set(0, 9.2, 18)
menuCam.lookAt(0, 2.8, 0)
