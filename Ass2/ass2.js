////////////////////////////////////////////////////////////////////////
//  A simple WebGL program to draw a 3D cube wirh basic interaction.
//

var gl;
var canvas;
var buf;
var indexBuf;
var aPositionLocation;
var uColorLocation;
var uLightLocation;
var uLightColor;
var uPMatrixLocation;
var uNMatrixLocation;
var uMMatrixLocation;
var uVMatrixLocation;
var matrixStack = [];

var cubeNormalBuf;
var spBuf;
var spIndexBuf;
var spNormalBuf;

var spVerts = [];
var spIndicies = [];
var spNormals = [];

var degree11 = 0.0;
var degree01 = 0.0;
var degree12 = 0.0;
var degree02 = 0.0;
var degree13 = 0.0;
var degree03 = 0.0;
var prevMouseX = 0.0;
var prevMouseY = 0.0;
var glob_flag="sv";
var anim="off";
var animation;
var theta=0;
var radii=2;
// initialize model, view, and projection matrices
var vMatrix = mat4.create(); // view matrix
var mMatrix = mat4.create(); // model matrix
var pMatrix = mat4.create(); //projection matrix
var nMatrix = mat4.create();
var matrix = mat4.create();
// specify camera/eye coordinate system parameters
var eyePos = [0.0, 0.0, 2.0];
var COI = [0.0, 0.0, 0.0];
var viewUp = [0.0, 1.0, 0.0];
var lightPos=[0.8,0.6,1.2];
var lightColor=[1.0,1.0,1.0];

// Vertex shader code -----> flat
const vertexShaderCode_flat = `#version 300 es
in vec3 aPosition;
uniform mat4 uMMatrix;
uniform mat4 uPMatrix;
uniform mat4 uNMatrix;
uniform mat4 uVMatrix;
out vec3 posInEyeSpace;
out mat4 Vmatrix;
void main() {
  Vmatrix=uVMatrix;
  mat4 projectionModelView;
  mat4 m1;
	m1=uVMatrix*uMMatrix;
	projectionModelView=uPMatrix*m1;
  gl_Position = projectionModelView*vec4(aPosition,1.0);
  gl_PointSize=5.0;
  posInEyeSpace = vec3(m1*vec4(aPosition,1.0));
}`;
// Fragment shader code ---->flat
const fragShaderCode_flat = `#version 300 es
precision mediump float;
out vec4 fragColor;
in mat4 Vmatrix;
in vec3 posInEyeSpace;
uniform vec4 objColor;
uniform vec3 lightLocation;
uniform vec3 lightColor;

void main() {
  vec3 normal=normalize(cross(dFdx(posInEyeSpace),dFdy(posInEyeSpace)));
  vec3 L=normalize(vec3(Vmatrix*vec4(lightLocation,1.0))-posInEyeSpace);
  vec3 R=normalize(-reflect(L,normal));
  vec3 V=normalize(-posInEyeSpace);
  float cos_theta=max(dot(normal,L),0.0);
  vec3 ldiff=cos_theta*vec3(objColor);
  float cos_phi=max(dot(V,R),0.0);
  vec3 lspec=(pow(cos_phi,26.0))*lightColor;
  vec3 lamb=0.6*(vec3(objColor));
  fragColor=vec4(ldiff+lamb+lspec,1.0);
}`;

// Vertex shader code -----> goroud
const vertexShaderCode_gouraud = `#version 300 es
in vec3 aPosition;
in vec3 aNormal;
uniform mat4 uMMatrix;
uniform mat4 uPMatrix;
uniform mat4 uNMatrix;
uniform mat4 uVMatrix;
uniform vec4 objColor;
uniform vec3 lightLocation;
uniform vec3 lightColor;
out vec4 color;

void main() {
  mat4 Vmatrix=uVMatrix;
  mat4 projectionModelView;
  mat4 m1;
	m1=uVMatrix*uMMatrix;
	projectionModelView=uPMatrix*m1;
  gl_Position = projectionModelView*vec4(aPosition,1.0);
  gl_PointSize=5.0;
  vec3 normal = normalize(vec3(uNMatrix*(vec4(aNormal,0.0))));
  vec3 posInEyeSpace = vec3(m1*vec4(aPosition,1.0));

  vec3 L=normalize(vec3(Vmatrix*vec4(lightLocation,1.0))-posInEyeSpace);
  vec3 R=normalize(-reflect(L,normal));
  vec3 V=normalize(-posInEyeSpace);
  float cos_theta=max(dot(normal,L),0.0);
  vec3 ldiff=cos_theta*vec3(objColor);
  float cos_phi=max(dot(V,R),0.0);
  vec3 lspec=(pow(cos_phi,26.0))*lightColor;
  vec3 lamb=0.6*(vec3(objColor));
  color=vec4(ldiff+lamb+lspec,1.0);
}`;
// Fragment shader code ----> goroud
const fragShaderCode_gouraud = `#version 300 es
precision mediump float;
out vec4 fragColor;
in vec4 color;

void main() {
  fragColor = color;
}`;

// Vertex shader code -----> phong
const vertexShaderCode_phong = `#version 300 es
in vec3 aPosition;
in vec3 aNormal;
uniform mat4 uMMatrix;
uniform mat4 uPMatrix;
uniform mat4 uNMatrix;
uniform mat4 uVMatrix;
out mat4 Vmatrix;
out vec3 normal;
out vec3 posInEyeSpace;
void main() {
  Vmatrix=uVMatrix;
  mat4 projectionModelView;
  mat4 m1;
	m1=uVMatrix*uMMatrix;
	projectionModelView=uPMatrix*m1;
  gl_Position = projectionModelView*vec4(aPosition,1.0);
  gl_PointSize=5.0;
  normal = normalize(vec3(uNMatrix*(vec4(aNormal,0.0))));
  posInEyeSpace = vec3(m1*vec4(aPosition,1.0));
}`;
// Fragment shader code ----> phong
const fragShaderCode_phong = `#version 300 es
precision mediump float;
out vec4 fragColor;
in vec3 normal;
in mat4 Vmatrix;
in vec3 posInEyeSpace;
uniform vec4 objColor;
uniform vec3 lightLocation;
uniform vec3 lightColor;

void main() {
  vec3 L=normalize(vec3(Vmatrix*vec4(lightLocation,1.0))-posInEyeSpace);
  vec3 R=normalize(-reflect(L,normal));
  vec3 V=normalize(-posInEyeSpace);
  float cos_theta=max(dot(normal,L),0.0);
  vec3 ldiff=cos_theta*vec3(objColor);
  float cos_phi=max(dot(V,R),0.0);
  vec3 lspec=(pow(cos_phi,26.0))*lightColor;
  vec3 lamb=0.6*(vec3(objColor));
  fragColor=vec4(ldiff+lamb+lspec,1.0);
}`;

function pushMatrix(stack, m) {
  //necessary because javascript only does shallow push
  var copy = mat4.create(m);
  stack.push(copy);
}

function popMatrix(stack) {
  if (stack.length > 0) return stack.pop();
  else console.log("stack has no matrix to pop!");
}

function degToRad(degrees) {
  return (degrees * Math.PI) / 180;
}

function vertexShaderSetup(vertexShaderCode) {
  shader = gl.createShader(gl.VERTEX_SHADER);
  gl.shaderSource(shader, vertexShaderCode);
  gl.compileShader(shader);
  // Error check whether the shader is compiled correctly
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    alert(gl.getShaderInfoLog(shader));
    return null;
  }
  return shader;
}

function fragmentShaderSetup(fragShaderCode) {
  shader = gl.createShader(gl.FRAGMENT_SHADER);
  gl.shaderSource(shader, fragShaderCode);
  gl.compileShader(shader);
  // Error check whether the shader is compiled correctly
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    alert(gl.getShaderInfoLog(shader));
    return null;
  }
  return shader;
}

function initShaders(vertexCode,fragCode) {
  shaderProgram = gl.createProgram();

  var vertexShader = vertexShaderSetup(vertexCode);
  var fragmentShader = fragmentShaderSetup(fragCode);

  // attach the shaders
  gl.attachShader(shaderProgram, vertexShader);
  gl.attachShader(shaderProgram, fragmentShader);
  //link the shader program
  gl.linkProgram(shaderProgram);

  // check for compilation and linking status
  if (!gl.getProgramParameter(shaderProgram, gl.LINK_STATUS)) {
    console.log(gl.getShaderInfoLog(vertexShader));
    console.log(gl.getShaderInfoLog(fragmentShader));
  }

  //finally use the program.
  gl.useProgram(shaderProgram);

  return shaderProgram;
}

function initGL(canvas) {
  try {
    gl = canvas.getContext("webgl2"); // the graphics webgl2 context
    gl.viewportWidth = canvas.width; // the width of the canvas
    gl.viewportHeight = canvas.height; // the height
    gl.enable(gl.SCISSOR_TEST);
  } catch (e) {}
  if (!gl) {
    alert("WebGL initialization failed");
  }
}

function degToRad(degrees) {
  return (degrees * Math.PI) / 180;
}
// Cube generation function with normals

function initCubeBuffer() {
  var vertices = [
    // Front face
    -0.5, -0.5, 0.5, 0.5, -0.5, 0.5, 0.5, 0.5, 0.5, -0.5, 0.5, 0.5,
    // Back face
    -0.5, -0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, -0.5, -0.5, 0.5, -0.5,
    // Top face
    -0.5, 0.5, -0.5, 0.5, 0.5, -0.5, 0.5, 0.5, 0.5, -0.5, 0.5, 0.5,
    // Bottom face
    -0.5, -0.5, -0.5, 0.5, -0.5, -0.5, 0.5, -0.5, 0.5, -0.5, -0.5, 0.5,
    // Right face
    0.5, -0.5, -0.5, 0.5, 0.5, -0.5, 0.5, 0.5, 0.5, 0.5, -0.5, 0.5,
    // Left face
    -0.5, -0.5, -0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, -0.5, -0.5, 0.5,
  ];
  buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
  buf.itemSize = 3;
  buf.numItems = vertices.length / 3;

  var normals = [
    // Front face
    0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0,
    // Back face
    0.0, 0.0, -1.0, 0.0, 0.0, -1.0, 0.0, 0.0, -1.0, 0.0, 0.0, -1.0,
    // Top face
    0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0,
    // Bottom face
    0.0, -1.0, 0.0, 0.0, -1.0, 0.0, 0.0, -1.0, 0.0, 0.0, -1.0, 0.0,
    // Right face
    1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0,
    // Left face
    -1.0, 0.0, 0.0, -1.0, 0.0, 0.0, -1.0, 0.0, 0.0, -1.0, 0.0, 0.0,
  ];
  cubeNormalBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, cubeNormalBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(normals), gl.STATIC_DRAW);
  cubeNormalBuf.itemSize = 3;
  cubeNormalBuf.numItems = normals.length / 3;


  var indices = [
    0,
    1,
    2,
    0,
    2,
    3, // Front face
    4,
    5,
    6,
    4,
    6,
    7, // Back face
    8,
    9,
    10,
    8,
    10,
    11, // Top face
    12,
    13,
    14,
    12,
    14,
    15, // Bottom face
    16,
    17,
    18,
    16,
    18,
    19, // Right face
    20,
    21,
    22,
    20,
    22,
    23, // Left face
    
  ];
  indexBuf = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuf);
  gl.bufferData(
    gl.ELEMENT_ARRAY_BUFFER,
    new Uint16Array(indices),
    gl.STATIC_DRAW
  );
  indexBuf.itemSize = 1;
  indexBuf.numItems = indices.length;
}

function drawCube(mMatrix,color) {
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.vertexAttribPointer(
    aPositionLocation,
    buf.itemSize,
    gl.FLOAT,
    false,
    0,
    0
  );
  gl.bindBuffer(gl.ARRAY_BUFFER, cubeNormalBuf);
  gl.vertexAttribPointer(
    aNormalLocation,
    cubeNormalBuf.itemSize,
    gl.FLOAT,
    false,
    0,
    0
  );
  // draw elementary arrays - triangle indices
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuf);

  gl.uniform4fv(uColorLocation, color);
  gl.uniform3fv(uLightLocation, lightPos);
  gl.uniform3fv(uLightColor, lightColor);
  gl.uniformMatrix4fv(uMMatrixLocation, false, mMatrix);
  gl.uniformMatrix4fv(uVMatrixLocation, false, vMatrix);
  gl.uniformMatrix4fv(uPMatrixLocation, false, pMatrix);
  gl.uniformMatrix4fv(uNMatrixLocation, false, nMatrix);

  // gl.drawElements(gl.TRIANGLES, indexBuf.numItems, gl.UNSIGNED_SHORT, 0);
  // gl.drawArrays(gl.LINE_LOOP, 0, indexBuf.numItems); // show lines
  // gl.drawArrays(gl.POINTS, 0, indexBuf.numItems); // show points
  if(glob_flag=="wv"){
    gl.drawArrays(gl.LINE_LOOP, 0, indexBuf.numItems);
  }
  else if(glob_flag=="sv"){
    gl.drawElements(gl.TRIANGLES, indexBuf.numItems, gl.UNSIGNED_SHORT, 0);
  }
  else if(glob_flag=="pv") {
    gl.drawArrays(gl.POINTS, 0, indexBuf.numItems);
  }
}

function initSphere(nslices, nstacks, radius) {
  var theta1, theta2;

  for (i = 0; i < nslices; i++) {
    spVerts.push(0);
    spVerts.push(-radius);
    spVerts.push(0);

    spNormals.push(0);
    spNormals.push(-1.0);
    spNormals.push(0);
  }

  for (j = 1; j < nstacks - 1; j++) {
    theta1 = (j * 2 * Math.PI) / nslices - Math.PI / 2;
    for (i = 0; i < nslices; i++) {
      theta2 = (i * 2 * Math.PI) / nslices;
      spVerts.push(radius * Math.cos(theta1) * Math.cos(theta2));
      spVerts.push(radius * Math.sin(theta1));
      spVerts.push(radius * Math.cos(theta1) * Math.sin(theta2));

      spNormals.push(Math.cos(theta1) * Math.cos(theta2));
      spNormals.push(Math.sin(theta1));
      spNormals.push(Math.cos(theta1) * Math.sin(theta2));
    }
  }

  for (i = 0; i < nslices; i++) {
    spVerts.push(0);
    spVerts.push(radius);
    spVerts.push(0);

    spNormals.push(0);
    spNormals.push(1.0);
    spNormals.push(0);
  }

  // setup the connectivity and indices
  for (j = 0; j < nstacks - 1; j++)
    for (i = 0; i <= nslices; i++) {
      var mi = i % nslices;
      var mi2 = (i + 1) % nslices;
      var idx = (j + 1) * nslices + mi;
      var idx2 = j * nslices + mi;
      var idx3 = j * nslices + mi2;
      var idx4 = (j + 1) * nslices + mi;
      var idx5 = j * nslices + mi2;
      var idx6 = (j + 1) * nslices + mi2;

      spIndicies.push(idx);
      spIndicies.push(idx2);
      spIndicies.push(idx3);
      spIndicies.push(idx4);
      spIndicies.push(idx5);
      spIndicies.push(idx6);
    }
}

function initSphereBuffer() {
  var nslices = 40; // use even number
  var nstacks = nslices;
  var radius = 1.0;
  initSphere(nslices, nstacks, radius);

  spBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, spBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(spVerts), gl.STATIC_DRAW);
  spBuf.itemSize = 3;
  spBuf.numItems = nslices * nstacks;

  spNormalBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, spNormalBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(spNormals), gl.STATIC_DRAW);
  spNormalBuf.itemSize = 3;
  spNormalBuf.numItems = nslices * nstacks;

  spIndexBuf = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, spIndexBuf);
  gl.bufferData(
    gl.ELEMENT_ARRAY_BUFFER,
    new Uint32Array(spIndicies),
    gl.STATIC_DRAW
  );
  spIndexBuf.itemsize = 1;
  spIndexBuf.numItems = (nstacks - 1) * 6 * (nslices + 1);
}

function drawSphere(mMatrix,color) {
  gl.bindBuffer(gl.ARRAY_BUFFER, spBuf);
  gl.vertexAttribPointer(
    aPositionLocation,
    spBuf.itemSize,
    gl.FLOAT,
    false,
    0,
    0
  );
  gl.bindBuffer(gl.ARRAY_BUFFER, spNormalBuf);
  gl.vertexAttribPointer(
    aNormalLocation,
    spNormalBuf.itemSize,
    gl.FLOAT,
    false,
    0,
    0
  );
  // draw elementary arrays - triangle indices
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, spIndexBuf);

  gl.uniform4fv(uColorLocation, color);
  gl.uniform3fv(uLightLocation, lightPos);
  gl.uniform3fv(uLightColor, lightColor);
  gl.uniformMatrix4fv(uMMatrixLocation, false, mMatrix);
  gl.uniformMatrix4fv(uVMatrixLocation, false, vMatrix);
  gl.uniformMatrix4fv(uPMatrixLocation, false, pMatrix);
  gl.uniformMatrix4fv(uNMatrixLocation, false, nMatrix);

  // gl.drawElements(gl.TRIANGLES, spIndexBuf.numItems, gl.UNSIGNED_INT, 0);
  // gl.drawArrays(gl.LINE_STRIP, 0, spIndexBuf.numItems); // show lines
  // gl.drawArrays(gl.POINTS, 0, spIndexBuf.numItems); // show points
  if(glob_flag=="wv"){
    gl.drawArrays(gl.LINE_LOOP, 0, spIndexBuf.numItems);
  }
  else if(glob_flag=="sv"){
    gl.drawElements(gl.TRIANGLES, spIndexBuf.numItems, gl.UNSIGNED_INT, 0);
  }
  else if(glob_flag=="pv") {
    gl.drawArrays(gl.POINTS, 0, spIndexBuf.numItems);
  }
}

//////////////////////////////////////////////////////////////////////
//Main drawing routine

function drawfig1(model_matrix,view_matrix,projection_matrix) {
  pushMatrix(matrixStack, model_matrix);
  var color = [0.567, 0.57, 0.357, 1];
  model_matrix=mat4.rotate(model_matrix,degToRad(-55),[0,1,0]);
  model_matrix=mat4.translate(model_matrix,[0.0,-0.2,0]);
  model_matrix=mat4.scale(model_matrix,[0.4,0.8,0.5]);
  drawCube(model_matrix,color);
  model_matrix=popMatrix(matrixStack);
  pushMatrix(matrixStack, model_matrix);
  var color = [0.0, 0.28, 0.41, 1];
  // model_matrix=mat4.rotate(model_matrix,degToRad(-55),[0,1,0]);
  model_matrix=mat4.translate(model_matrix,[0.0,0.43,0]);
  model_matrix=mat4.scale(model_matrix,[0.24,0.24,0.24]);
  drawSphere(model_matrix,color);
  model_matrix=popMatrix(matrixStack);
}

function drawfig2(model_matrix,view_matrix,projection_matrix) {
  pushMatrix(matrixStack, model_matrix);
  var color = [0.472, 0.472, 0.472, 1];
  model_matrix=mat4.translate(model_matrix,[0.0,-0.5,0]);
  model_matrix=mat4.scale(model_matrix,[0.3,0.3,0.3]);
  drawSphere(model_matrix,color);
  model_matrix=popMatrix(matrixStack);

  pushMatrix(matrixStack, model_matrix);
  var color = [0.0, 0.468, 0, 1];
  model_matrix=mat4.rotate(model_matrix,degToRad(-22),[0,0,1]);
  model_matrix=mat4.rotate(model_matrix,degToRad(-4),[0,1,0]);
  model_matrix=mat4.rotate(model_matrix,degToRad(6),[1,0,0]);
  model_matrix=mat4.translate(model_matrix,[-0.25,-0.34,0.1]);
  model_matrix=mat4.scale(model_matrix,[0.3,0.3,0.3]);
  drawCube(model_matrix,color);
  model_matrix=popMatrix(matrixStack);

  pushMatrix(matrixStack, model_matrix);
  var color = [0.472, 0.472, 0.472, 1];
  model_matrix=mat4.translate(model_matrix,[-0.26,0.06,0.04]);
  model_matrix=mat4.scale(model_matrix,[0.16,0.16,0.16]);
  drawSphere(model_matrix,color);
  model_matrix=popMatrix(matrixStack);

  pushMatrix(matrixStack, model_matrix);
  var color = [0.0, 0.468, 0, 1];
  model_matrix=mat4.rotate(model_matrix,degToRad(30),[0,0,1]);
  model_matrix=mat4.rotate(model_matrix,degToRad(4),[0,1,0]);
  model_matrix=mat4.rotate(model_matrix,degToRad(18),[1,0,0]);
  model_matrix=mat4.translate(model_matrix,[0.06,0.2,-0.01]);
  model_matrix=mat4.scale(model_matrix,[0.2,0.2,0.2]);
  drawCube(model_matrix,color);
  model_matrix=popMatrix(matrixStack);

  pushMatrix(matrixStack, model_matrix);
  var color = [0.472, 0.472, 0.472, 1];
  model_matrix=mat4.translate(model_matrix,[-0.12,0.36,0.14]);
  model_matrix=mat4.scale(model_matrix,[0.1,0.1,0.1]);
  drawSphere(model_matrix,color);
  model_matrix=popMatrix(matrixStack);
}

function drawfig3(model_matrix,view_matrix,projection_matrix) {
  model_matrix=mat4.rotate(model_matrix,degToRad(30),[0,1,0]);
  model_matrix=mat4.rotate(model_matrix,degToRad(2),[1,0,0]);
  model_matrix=mat4.rotate(model_matrix,degToRad(2),[0,0,1]);
  pushMatrix(matrixStack, model_matrix);
  var color = [0.0, 0.576, 0.19, 1];
  model_matrix=mat4.translate(model_matrix,[0.0,-0.64,0]);
  model_matrix=mat4.scale(model_matrix,[0.2,0.2,0.2]);
  drawSphere(model_matrix,color);
  model_matrix=popMatrix(matrixStack);

  pushMatrix(matrixStack, model_matrix);
  color = [0.578, 0.195, 0.07, 1];
  model_matrix=mat4.translate(model_matrix,[0.0,-0.422,0]);
  model_matrix=mat4.scale(model_matrix,[1.2,0.04,0.5]);
  drawCube(model_matrix,color);
  model_matrix=popMatrix(matrixStack);

  for(var i=0;i<2;i++) {
    pushMatrix(matrixStack, model_matrix);
    if(i==0) color = [0.23, 0.234, 0.5, 1];
    else color = [0.09, 0.285, 0.332, 1];
    model_matrix=mat4.translate(model_matrix,[-0.4+0.8*i,-0.244,0]);
    model_matrix=mat4.scale(model_matrix,[0.16,0.16,0.16]);
    drawSphere(model_matrix,color);
    model_matrix=popMatrix(matrixStack);
  }
  for(var i=0;i<2;i++) {
    pushMatrix(matrixStack, model_matrix);
    if(i==0) color = [0.574, 0.574, 0.0, 1];
    else color = [0.16, 0.582, 0.449, 1];
    model_matrix=mat4.translate(model_matrix,[-0.4+0.8*i,-0.072,0]);
    model_matrix=mat4.rotate(model_matrix,degToRad(90),[0,1,0]);
    model_matrix=mat4.scale(model_matrix,[1,0.03,0.4]);
    drawCube(model_matrix,color);
    model_matrix=popMatrix(matrixStack);
  }
  for(var i=0;i<2;i++) {
    pushMatrix(matrixStack, model_matrix);
    if(i==0) color = [0.515, 0.0, 0.515, 1];
    else color = [0.429, 0.3, 0.09, 1];
    model_matrix=mat4.translate(model_matrix,[-0.4+0.8*i,0.1,0]);
    model_matrix=mat4.scale(model_matrix,[0.16,0.16,0.16]);
    drawSphere(model_matrix,color);
    model_matrix=popMatrix(matrixStack);
  }

  pushMatrix(matrixStack, model_matrix);
  color = [0.578, 0.195, 0.07, 1];
  model_matrix=mat4.translate(model_matrix,[0.0,0.28,0]);
  model_matrix=mat4.scale(model_matrix,[1.2,0.04,0.5]);
  drawCube(model_matrix,color);
  model_matrix=popMatrix(matrixStack);

  pushMatrix(matrixStack, model_matrix);
  color = [0.339, 0.339, 0.4375, 1];
  model_matrix=mat4.translate(model_matrix,[0.0,0.5,0]);
  model_matrix=mat4.scale(model_matrix,[0.2,0.2,0.2]);
  drawSphere(model_matrix,color);
  model_matrix=popMatrix(matrixStack);
}

function init_stuff(shaderProgram){
  aPositionLocation = gl.getAttribLocation(shaderProgram, "aPosition");
  aNormalLocation = gl.getAttribLocation(shaderProgram, "aNormal");
  uMMatrixLocation = gl.getUniformLocation(shaderProgram, "uMMatrix");
  uVMatrixLocation = gl.getUniformLocation(shaderProgram, "uVMatrix");
  uPMatrixLocation = gl.getUniformLocation(shaderProgram, "uPMatrix");
  uNMatrixLocation = gl.getUniformLocation(shaderProgram, "uNMatrix");
  uColorLocation = gl.getUniformLocation(shaderProgram, "objColor");
  uLightLocation = gl.getUniformLocation(shaderProgram, "lightLocation");
  uLightColor = gl.getUniformLocation(shaderProgram, "lightColor");
  //enable the attribute arrays
  gl.enableVertexAttribArray(aPositionLocation);
  gl.enableVertexAttribArray(aNormalLocation);
  gl.enable(gl.DEPTH_TEST);

  //initialize buffers for the square
  initCubeBuffer();
  initSphereBuffer();
}

function stuff(a){
  if(a==1) {
    shaderProgram = initShaders(vertexShaderCode_flat,fragShaderCode_flat);
    //get locations of attributes and uniforms declared in the shader
    init_stuff(shaderProgram);

    gl.viewport(0, 0, gl.viewportWidth/3, gl.viewportHeight);
    gl.scissor(0, 0, gl.viewportWidth/3, gl.viewportHeight);
    gl.clearColor(0.824, 0.824, 0.93, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    // set up the view matrix, multiply into the modelview matrix
    mat4.identity(vMatrix);
    vMatrix = mat4.lookAt(eyePos, COI, viewUp, vMatrix);

    //set up perspective projection matrix
    mat4.identity(pMatrix);
    mat4.perspective(50, 1.0, 0.1, 1000, pMatrix);

    //set up the model matrix
    mat4.identity(mMatrix);

    // transformations applied here on model matrix
    mMatrix = mat4.rotate(mMatrix, degToRad(degree01), [0, 1, 0]);
    mMatrix = mat4.rotate(mMatrix, degToRad(degree11), [1, 0, 0]);

    // normal matrix
    nMatrix=mat4.transpose(mat4.inverse(mat4.multiply(mMatrix,vMatrix,nMatrix)));
  }
  else if(a==2) {
    shaderProgram = initShaders(vertexShaderCode_gouraud,fragShaderCode_gouraud);

    //get locations of attributes and uniforms declared in the shader
    init_stuff(shaderProgram);

    gl.viewport(gl.viewportWidth/3, 0, gl.viewportWidth/3, gl.viewportHeight);
    gl.scissor(gl.viewportWidth/3, 0, gl.viewportWidth/3, gl.viewportHeight);
    gl.clearColor(0.929, 0.824, 0.82, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    // set up the view matrix, multiply into the modelview matrix
    mat4.identity(vMatrix);
    vMatrix = mat4.lookAt(eyePos, COI, viewUp, vMatrix);

    //set up perspective projection matrix
    mat4.identity(pMatrix);
    mat4.perspective(50, 1.0, 0.1, 1000, pMatrix);

    //set up the model matrix
    mat4.identity(mMatrix);

    // transformations applied here on model matrix
    mMatrix = mat4.rotate(mMatrix, degToRad(degree02), [0, 1, 0]);
    mMatrix = mat4.rotate(mMatrix, degToRad(degree12), [1, 0, 0]);
    // normal matrix
    nMatrix=mat4.transpose(mat4.inverse(mat4.multiply(mMatrix,vMatrix,nMatrix)));
  }
  else if(a==3) {
    shaderProgram = initShaders(vertexShaderCode_phong,fragShaderCode_phong);

    //get locations of attributes and uniforms declared in the shader
    init_stuff(shaderProgram);

    gl.viewport(2*gl.viewportWidth/3, 0, gl.viewportWidth/3, gl.viewportHeight);
    gl.scissor(2*gl.viewportWidth/3, 0, gl.viewportWidth/3, gl.viewportHeight);
    gl.clearColor(0.824, 0.929, 0.828, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    // set up the view matrix, multiply into the modelview matrix
    mat4.identity(vMatrix);
    vMatrix = mat4.lookAt(eyePos, COI, viewUp, vMatrix);

    //set up perspective projection matrix
    mat4.identity(pMatrix);
    mat4.perspective(50, 1.0, 0.1, 1000, pMatrix);

    //set up the model matrix
    mat4.identity(mMatrix);

    // transformations applied here on model matrix
    mMatrix = mat4.rotate(mMatrix, degToRad(degree03), [0, 1, 0]);
    mMatrix = mat4.rotate(mMatrix, degToRad(degree13), [1, 0, 0]);
    // normal matrix
    nMatrix=mat4.transpose(mat4.inverse(mat4.multiply(mMatrix,vMatrix,nMatrix)));
  }
}

function drawScene() {
  if(anim=="on") {
    if (animation) {
      window.cancelAnimationFrame(animation);
    }
    var animate = function() {
      if(anim=="on") {
        theta=(theta+5)%360;
      }
      eyePos[0]=radii*Math.sin(degToRad(theta));
      eyePos[2]=radii*Math.cos(degToRad(theta));
      // gl.enable(gl.SCISSOR_TEST);
      stuff(1);
      drawfig1(mMatrix,vMatrix,pMatrix);
      stuff(2);
      drawfig2(mMatrix,vMatrix,pMatrix);
      stuff(3);
      drawfig3(mMatrix,vMatrix,pMatrix);
      animation = window.requestAnimationFrame(animate);
    }
    animate();
  }
  else if(anim=="off") {
    // gl.enable(gl.SCISSOR_TEST);
    stuff(1);
    drawfig1(mMatrix,vMatrix,pMatrix);
    stuff(2);
    drawfig2(mMatrix,vMatrix,pMatrix);
    stuff(3);
    drawfig3(mMatrix,vMatrix,pMatrix);
  }
}

function onMouseDown(event) {
  document.addEventListener("mousemove", onMouseMove, false);
  document.addEventListener("mouseup", onMouseUp, false);
  document.addEventListener("mouseout", onMouseOut, false);

  if (
    event.layerX <= canvas.width &&
    event.layerX >= 0 &&
    event.layerY <= canvas.height &&
    event.layerY >= 0
  ) {
    prevMouseX = event.clientX;
    prevMouseY = canvas.height - event.clientY;
  }
}

function onMouseMove(event) {
  // make mouse interaction only within canvas
  if (event.layerX <= canvas.width/3 && event.layerX >= 0 && event.layerY <= canvas.height && event.layerY >= 0) {
    var mouseX = event.clientX;
    var diffX1 = mouseX - prevMouseX;
    prevMouseX = mouseX;
    degree01 = degree01 + diffX1 / 5;

    var mouseY = canvas.height - event.clientY;
    var diffY2 = mouseY - prevMouseY;
    prevMouseY = mouseY;
    degree11 = degree11 - diffY2 / 5;

    drawScene();
  }
  else if (event.layerX <= 2*(canvas.width/3) && event.layerX >= canvas.width/3 && event.layerY <= canvas.height && event.layerY >= 0) {
    var mouseX = event.clientX;
    var diffX1 = mouseX - prevMouseX;
    prevMouseX = mouseX;
    degree02 = degree02 + diffX1 / 5;

    var mouseY = canvas.height - event.clientY;
    var diffY2 = mouseY - prevMouseY;
    prevMouseY = mouseY;
    degree12 = degree12 - diffY2 / 5;

    drawScene();
  }
  else if (event.layerX <= canvas.width && event.layerX >= 2*(canvas.width/3) && event.layerY <= canvas.height && event.layerY >= 0) {
    var mouseX = event.clientX;
    var diffX1 = mouseX - prevMouseX;
    prevMouseX = mouseX;
    degree03 = degree03 + diffX1 / 5;

    var mouseY = canvas.height - event.clientY;
    var diffY2 = mouseY - prevMouseY;
    prevMouseY = mouseY;
    degree13 = degree13 - diffY2 / 5;

    drawScene();
  }
}

function onMouseUp(event) {
  document.removeEventListener("mousemove", onMouseMove, false);
  document.removeEventListener("mouseup", onMouseUp, false);
  document.removeEventListener("mouseout", onMouseOut, false);
}

function onMouseOut(event) {
  document.removeEventListener("mousemove", onMouseMove, false);
  document.removeEventListener("mouseup", onMouseUp, false);
  document.removeEventListener("mouseout", onMouseOut, false);
}

// This is the entry point from the html
function webGLStart() {
  canvas = document.getElementById("yash_ass2");
  document.addEventListener("mousedown", onMouseDown, false);

  // initialize WebGL
  initGL(canvas);
  var camera_position = document.getElementById("sliderRange");
  var output = document.getElementById("demo");
  output.innerHTML = camera_position.value;
  camera_position.oninput = function() {
    output.innerHTML = this.value/10;
    eyePos[2]=this.value/10;
    radii=eyePos[2];
    drawScene();
  }
  var x_cord = document.getElementById("x_cord");
  var output1 = document.getElementById("demo1");
  output1.innerHTML = x_cord.value;
  x_cord.oninput = function() {
    output1.innerHTML = this.value/10;
    lightPos[0]=this.value/10;
    drawScene();
  }
  var y_cord = document.getElementById("y_cord");
  var output2 = document.getElementById("demo2");
  output2.innerHTML = y_cord.value;
  y_cord.oninput = function() {
    output2.innerHTML = this.value/10;
    lightPos[1]=this.value/10;
    drawScene();
  }
  var z_cord = document.getElementById("z_cord");
  var output3 = document.getElementById("demo3");
  output3.innerHTML = z_cord.value;
  z_cord.oninput = function() {
    output3.innerHTML = this.value/10;
    lightPos[2]=this.value/10;
    drawScene();
  }
  const colorPicker = document.getElementById("colorPicker");
  colorPicker.addEventListener("input", function(event) {
      const selectedColor = event.target.value;
      lightColor[0] = parseInt(selectedColor.slice(1, 3), 16) / 256;
      lightColor[1] = parseInt(selectedColor.slice(3, 5), 16) / 256;
      lightColor[2] = parseInt(selectedColor.slice(5, 7), 16) / 256;
      drawScene();
  });
  drawScene();
}

function fun(elem) {
  glob_flag=elem.id;
  drawScene();
}

function fun1(elem) {
  if(anim=="on") {
    anim="off";
  }
  else {
    anim=elem.id;
  }
  drawScene();
}


