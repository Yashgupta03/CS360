////////////////////////////////////////////////////////////////////////
// ---------------------------------------------------------------------ASSIGNMENT-1--------------------------------------------------------------
//

var gl;
var color;
var matrixStack = [];
var glob_flag=0;
var flag1=0;
var flag2=0;
var animation;
var deg0 = 0;
var deg1 = 0;
var deg2=0;
var dist=0;
var dis_car=0;
var view_car=0;
var night_view=0;
var day_view=1;

var mMatrix = mat4.create();
var uMMatrixLocation;

var circleBuf;
var circleIndexBuf;

var sqVertexPositionBuffer;
var sqVertexIndexBuffer;

var aPositionLocation;
var uColorLoc;

const vertexShaderCode = `#version 300 es
in vec2 aPosition;
uniform mat4 uMMatrix;

void main() {
  gl_Position = uMMatrix*vec4(aPosition,0.0,1.0);
  gl_PointSize = 3.0;
}`;

const fragShaderCode = `#version 300 es
precision mediump float;
out vec4 fragColor;

uniform vec4 color;

void main() {
  fragColor = color;
}`;

function fun(elem) {
    glob_flag=elem.id;
}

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

function initShaders() {
  shaderProgram = gl.createProgram();

  var vertexShader = vertexShaderSetup(vertexShaderCode);
  var fragmentShader = fragmentShaderSetup(fragShaderCode);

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
  } catch (e) {}
  if (!gl) {
    alert("WebGL initialization failed");
  }
}

function initSquareBuffer() {
  // buffer for point locations
  const sqVertices = new Float32Array([
    0.5, 0.5, -0.5, 0.5, -0.5, -0.5, 0.5, -0.5,
  ]);
  sqVertexPositionBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, sqVertexPositionBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, sqVertices, gl.STATIC_DRAW);
  sqVertexPositionBuffer.itemSize = 2;
  sqVertexPositionBuffer.numItems = 4;

  // buffer for point indices
  const sqIndices = new Uint16Array([0, 1, 2, 0, 2, 3]);
  sqVertexIndexBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, sqVertexIndexBuffer);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, sqIndices, gl.STATIC_DRAW);
  sqVertexIndexBuffer.itemsize = 1;
  sqVertexIndexBuffer.numItems = 6;
}

function drawSquare(color, mMatrix) {
  gl.uniformMatrix4fv(uMMatrixLocation, false, mMatrix);

  // buffer for point locations
  gl.bindBuffer(gl.ARRAY_BUFFER, sqVertexPositionBuffer);
  gl.vertexAttribPointer(
    aPositionLocation,
    sqVertexPositionBuffer.itemSize,
    gl.FLOAT,
    false,
    0,
    0
  );

  // buffer for point indices
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, sqVertexIndexBuffer);

  gl.uniform4fv(uColorLoc, color);

  // now draw the square
    if(glob_flag=="wv"){
        gl.drawElements(gl.LINE_LOOP,sqVertexIndexBuffer.numItems,gl.UNSIGNED_SHORT,0);
    }
    else if(glob_flag=="sv"){
        gl.drawElements(gl.TRIANGLES,sqVertexIndexBuffer.numItems,gl.UNSIGNED_SHORT,0);
    }
    else {
        gl.drawElements(gl.POINTS,sqVertexIndexBuffer.numItems,gl.UNSIGNED_SHORT,0);
        }
}

function initTriangleBuffer() {
    // buffer for point locations
    const triangleVertices = new Float32Array([0.0, 0.5, -0.5, -0.5, 0.5, -0.5]);
    triangleBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, triangleBuf);
    gl.bufferData(gl.ARRAY_BUFFER, triangleVertices, gl.STATIC_DRAW);
    triangleBuf.itemSize = 2;
    triangleBuf.numItems = 3;
  
    // buffer for point indices
    const triangleIndices = new Uint16Array([0, 1, 2]);
    triangleIndexBuf = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, triangleIndexBuf);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, triangleIndices, gl.STATIC_DRAW);
    triangleIndexBuf.itemsize = 1;
    triangleIndexBuf.numItems = 3;
  }
  
function drawTriangle(color, mMatrix) {
    gl.uniformMatrix4fv(uMMatrixLocation, false, mMatrix);
  
    // buffer for point locations
    gl.bindBuffer(gl.ARRAY_BUFFER, triangleBuf);
    gl.vertexAttribPointer(
      aPositionLocation,
      triangleBuf.itemSize,
      gl.FLOAT,
      false,
      0,
      0
    );
  
    // buffer for point indices
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, triangleIndexBuf);
  
    gl.uniform4fv(uColorLoc, color);
  
    // now draw the square
    
    if(glob_flag=="wv"){
        gl.drawElements(gl.LINE_LOOP,triangleIndexBuf.numItems,gl.UNSIGNED_SHORT,0);
    }
    else if(glob_flag=="sv"){
        gl.drawElements(gl.TRIANGLES,triangleIndexBuf.numItems,gl.UNSIGNED_SHORT,0);
    }
    else {
        gl.drawElements(gl.POINTS,triangleIndexBuf.numItems,gl.UNSIGNED_SHORT,0);
    }
  }

function initCircleBuffer() {
    const CtriangleVertices = new Float32Array([0, 0, 0.5, 0, 0.5*Math.cos(degToRad(6)), 0.5*Math.sin(degToRad(6))]);
    CtriangleBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, CtriangleBuf);
    gl.bufferData(gl.ARRAY_BUFFER, CtriangleVertices, gl.STATIC_DRAW);
    CtriangleBuf.itemSize = 2;
    CtriangleBuf.numItems = 3;

    // buffer for point indices
    const CtriangleIndices = new Uint16Array([0, 1, 2]);
    CtriangleIndexBuf = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, CtriangleIndexBuf);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, CtriangleIndices, gl.STATIC_DRAW);
    CtriangleIndexBuf.itemsize = 1;
    CtriangleIndexBuf.numItems = 3;
}

function Sector(color, mMatrix) {
    gl.uniformMatrix4fv(uMMatrixLocation, false, mMatrix);
  
    // buffer for point locations
    gl.bindBuffer(gl.ARRAY_BUFFER, CtriangleBuf);
    gl.vertexAttribPointer(
      aPositionLocation,
      CtriangleBuf.itemSize,
      gl.FLOAT,
      false,
      0,
      0
    );
  
    // buffer for point indices
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, CtriangleIndexBuf);
  
    gl.uniform4fv(uColorLoc, color);
  
    // now draw the square
    if(glob_flag=="wv"){
        gl.drawElements(gl.LINE_LOOP,CtriangleIndexBuf.numItems,gl.UNSIGNED_SHORT,0);
    }
    else if(glob_flag=="sv"){
        gl.drawElements(gl.TRIANGLES,CtriangleIndexBuf.numItems,gl.UNSIGNED_SHORT,0);
    }
    else {
        gl.drawElements(gl.POINTS,CtriangleIndexBuf.numItems,gl.UNSIGNED_SHORT,0);
    }
}

function drawCircle(color,matrix) {
    for(var i=0;i<60;i++) {
        matrix=mat4.rotate(matrix,degToRad(6),[0,0,1]);
        Sector(color,matrix);
    }
}

function drawTrapezium(color,matrix) {
    pushMatrix(matrixStack, matrix);
    matrix=mat4.translate(matrix,[-0.1,0,0]);
    matrix=mat4.scale(matrix,[0.15,0.2,1]);
    drawTriangle(color,matrix);
    matrix=popMatrix(matrixStack);
    pushMatrix(matrixStack, matrix);
    matrix=mat4.translate(matrix,[0.1,0,0]);
    matrix=mat4.scale(matrix,[0.15,0.2,1]);
    drawTriangle(color,matrix);
    matrix=popMatrix(matrixStack);

    pushMatrix(matrixStack, matrix);
    // matrix=mat4.translate(matrix,[0.1,0,0]);
    matrix=mat4.scale(matrix,[0.2,0.2,1]);
    drawSquare(color,matrix);
    matrix=popMatrix(matrixStack);

}

function drawTrapezium_alter(color,matrix) {
  pushMatrix(matrixStack, matrix);
  matrix=mat4.translate(matrix,[-0.1,0,0]);
  matrix=mat4.scale(matrix,[0.08,0.2,1]);
  drawTriangle(color,matrix);
  matrix=popMatrix(matrixStack);
  pushMatrix(matrixStack, matrix);
  matrix=mat4.translate(matrix,[0.1,0,0]);
  matrix=mat4.scale(matrix,[0.08,0.2,1]);
  drawTriangle(color,matrix);
  matrix=popMatrix(matrixStack);

  pushMatrix(matrixStack, matrix);
  // matrix=mat4.translate(matrix,[0.1,0,0]);
  matrix=mat4.scale(matrix,[0.2,0.2,1]);
  drawSquare(color,matrix);
  matrix=popMatrix(matrixStack);

}
  
function drawSun(matrix,deg1) {
    color = [0.992, 0.875, 0.004, 1];
    // matrix=mat4.translate(matrix,[-0.75,0.75,0]);
    pushMatrix(matrixStack, matrix);
    matrix=mat4.scale(matrix,[0.32,0.32,1]);
    drawCircle(color,matrix);
    matrix=popMatrix(matrixStack);
    for(var i=1;i<5;i=i+2) {
        pushMatrix(matrixStack, matrix);
        matrix=mat4.rotate(matrix,degToRad(22*i+deg1),[0,0,1]);
        matrix=mat4.scale(matrix,[0.5,0.01,1]);
        drawSquare(color,matrix);
        matrix=popMatrix(matrixStack);
        pushMatrix(matrixStack, matrix);
        matrix=mat4.rotate(matrix,degToRad(-22*i+deg1),[0,0,1]);
        matrix=mat4.scale(matrix,[0.5,0.01,1]);
        drawSquare(color,matrix);
        matrix=popMatrix(matrixStack);
    }
}

function drawMoon(matrix) {
  color = [1,1,1,1];
  // matrix=mat4.translate(matrix,[-0.75,0.75,0]);
  pushMatrix(matrixStack, matrix);
  matrix=mat4.scale(matrix,[0.32,0.32,1]);
  drawCircle(color,matrix);
  matrix=popMatrix(matrixStack);
}

function drawStar(matrix) {
  matrix=mat4.scale(matrix,[0.03,0.03,1]);
  color = [1,1,1,1];
  pushMatrix(matrixStack, matrix);
  matrix=mat4.translate(matrix,[0,0.18,0]);
  matrix=mat4.scale(matrix,[1,0.9,1]);
  drawTriangle(color,matrix);
  matrix=popMatrix(matrixStack);

  pushMatrix(matrixStack, matrix);
  matrix=mat4.translate(matrix,[0,-0.18,0]);
  matrix=mat4.scale(matrix,[1,0.9,1]);
  matrix=mat4.rotate(matrix,degToRad(180),[0,0,1]);
  drawTriangle(color,matrix);
  matrix=popMatrix(matrixStack);
}

function drawHouse(matrix) {
    //main square
    pushMatrix(matrixStack, matrix);
    color = [0.875, 0.875, 0.875, 1];
    matrix=mat4.translate(matrix,[0,-0.2,0]);
    matrix=mat4.scale(matrix,[0.45,0.25,1]);
    drawSquare(color,matrix);
    matrix=popMatrix(matrixStack);
    //top trapezium
    pushMatrix(matrixStack, matrix);
    color = [0.992, 0.257, 0.0, 1];
    matrix=mat4.scale(matrix,[1.7,1,1]);
    drawTrapezium(color,matrix);
    matrix=popMatrix(matrixStack);
    //door
    pushMatrix(matrixStack, matrix);
    color = [0.875, 0.66, 0.0, 1];
    matrix=mat4.translate(matrix,[0,-0.254,0]);
    matrix=mat4.scale(matrix,[0.06,0.14,1]);
    drawSquare(color,matrix);
    matrix=popMatrix(matrixStack);
    //window right
    pushMatrix(matrixStack, matrix);
    matrix=mat4.translate(matrix,[0.12,-0.18,0]);
    matrix=mat4.scale(matrix,[0.06,0.06,1]);
    drawSquare(color,matrix);
    matrix=popMatrix(matrixStack);
    //window left
    pushMatrix(matrixStack, matrix);
    matrix=mat4.translate(matrix,[-0.12,-0.18,0]);
    matrix=mat4.scale(matrix,[0.06,0.06,1]);
    drawSquare(color,matrix);
    matrix=popMatrix(matrixStack);
}

function drawCar(matrix) {
    //top trapezium
    pushMatrix(matrixStack, matrix);
    color = [0.765, 0.355, 0.261, 1];
    matrix=mat4.scale(matrix,[1,0.5,1]);
    drawTrapezium_alter(color,matrix);
    matrix=popMatrix(matrixStack);
    //outer wheel
    pushMatrix(matrixStack, matrix);
    color = [0.0, 0.0, 0, 1];
    matrix=mat4.translate(matrix,[0.14,-0.17,0]);
    matrix=mat4.scale(matrix,[0.11,0.11,1]);
    drawCircle(color,matrix);
    matrix=popMatrix(matrixStack);
    pushMatrix(matrixStack, matrix);
    matrix=mat4.translate(matrix,[-0.14,-0.17,0]);
    matrix=mat4.scale(matrix,[0.11,0.11,1]);
    drawCircle(color,matrix);
    matrix=popMatrix(matrixStack);
     //inner wheel
     pushMatrix(matrixStack, matrix);
     color = [0.5, 0.5, 0.5, 1];
     matrix=mat4.translate(matrix,[0.14,-0.17,0]);
     matrix=mat4.scale(matrix,[0.08,0.08,1]);
     drawCircle(color,matrix);
     matrix=popMatrix(matrixStack);
     pushMatrix(matrixStack, matrix);
     matrix=mat4.translate(matrix,[-0.14,-0.17,0]);
     matrix=mat4.scale(matrix,[0.08,0.08,1]);
     drawCircle(color,matrix);
     matrix=popMatrix(matrixStack);
    //bottom trapezium
    pushMatrix(matrixStack, matrix);
    color = [0.0, 0.453, 0.875, 1];
    matrix=mat4.translate(matrix,[0.0,-0.09,0]);
    matrix=mat4.scale(matrix,[2,0.55,1]);
    drawTrapezium_alter(color,matrix);
    matrix=popMatrix(matrixStack);

}

function drawTree(matrix) {
    color = [0.2617, 0.5898, 0.332, 1];

    pushMatrix(matrixStack, matrix);
    matrix=mat4.translate(matrix,[0,0,0]);
    matrix=mat4.scale(matrix,[0.3,0.2,1]);
    drawTriangle(color,matrix);
    matrix=popMatrix(matrixStack);

    color = [0.41, 0.691, 0.352, 1];
    pushMatrix(matrixStack, matrix);
    matrix=mat4.translate(matrix,[0,0.02,0]);
    matrix=mat4.scale(matrix,[0.34,0.2,1]);
    drawTriangle(color,matrix);
    matrix=popMatrix(matrixStack);

    color = [0.5, 0.789, 0.371, 1];
    pushMatrix(matrixStack, matrix);
    matrix=mat4.translate(matrix,[0,0.08,0]);
    matrix=mat4.scale(matrix,[0.38,0.26,1]);
    drawTriangle(color,matrix);
    matrix=popMatrix(matrixStack);
    
    color = [0.4726, 0.31, 0.30, 1];
    pushMatrix(matrixStack, matrix);
    matrix=mat4.translate(matrix,[0,-0.2,0]);
    matrix=mat4.scale(matrix,[0.04,0.2,1]);
    drawSquare(color,matrix);
    matrix=popMatrix(matrixStack);
}

function drawWindMill(matrix,deg0) {
    //stick
    color = [0.2, 0.2, 0.2, 1];
    pushMatrix(matrixStack, matrix);
    matrix=mat4.translate(matrix,[0,-0.43,0]);
    matrix=mat4.scale(matrix,[0.04,0.9,1]);
    drawSquare(color,matrix);
    matrix=popMatrix(matrixStack);
    //wheels
    color = [0.699, 0.699, 0.222, 1];
    for(var i=0;i<4;i++) {
        pushMatrix(matrixStack, matrix);
        matrix=mat4.rotate(matrix,degToRad(45),[0,0,1]);
        matrix=mat4.rotate(matrix,degToRad(90*i-deg0),[0,0,1]);
        matrix=mat4.translate(matrix,[0,-0.126,0]);
        matrix=mat4.scale(matrix,[0.1,0.5,1]);
        drawTriangle(color,matrix);
        matrix=popMatrix(matrixStack);
    }
    
    //centre
    color = [0.0, 0.0, 0.0, 1];
    pushMatrix(matrixStack, matrix);
    // matrix=mat4.translate(matrix,[0,0.08,0]);
    matrix=mat4.scale(matrix,[0.08,0.08,1]);
    drawCircle(color,matrix);
    matrix=popMatrix(matrixStack);
}

function drawMountain(matrix,flag=1) {
    color = [0.48, 0.36, 0.27, 1];
    if(flag==0){
        color = [0.566, 0.472, 0.339, 1];
    }
    pushMatrix(matrixStack, matrix);
    matrix=mat4.scale(matrix,[0.8,0.2,1]);
    drawTriangle(color,matrix);
    matrix=popMatrix(matrixStack);
    if(flag==1) {
        color = [0.566, 0.472, 0.339, 1];
        pushMatrix(matrixStack, matrix);
        matrix=mat4.translate(matrix,[0.01,0,0]);
        matrix=mat4.rotate(matrix,degToRad(6),[0,0,1]);
        matrix=mat4.scale(matrix,[0.8,0.2,1]);
        drawTriangle(color,matrix);
        matrix=popMatrix(matrixStack);
    }
}

function drawRiver(matrix) {
    color=[0.164,0.39,0.96,1];
    pushMatrix(matrixStack, matrix);
    matrix=mat4.scale(matrix,[2,0.2,1]);
    drawSquare(color,matrix);
    matrix=popMatrix(matrixStack);

    color=[0.613,0.71,0.91,1];
    pushMatrix(matrixStack, matrix);
    matrix=mat4.translate(matrix,[-0.6,0,0]);
    matrix=mat4.scale(matrix,[0.4,0.005,1]);
    drawSquare(color,matrix);
    matrix=popMatrix(matrixStack);

    pushMatrix(matrixStack, matrix);
    matrix=mat4.translate(matrix,[0.6,-0.05,0]);
    matrix=mat4.scale(matrix,[0.4,0.005,1]);
    drawSquare(color,matrix);
    matrix=popMatrix(matrixStack);

    pushMatrix(matrixStack, matrix);
    matrix=mat4.translate(matrix,[0,0.05,0]);
    matrix=mat4.scale(matrix,[0.4,0.005,1]);
    drawSquare(color,matrix);
    matrix=popMatrix(matrixStack);
}

function drawBird(matrix,deg2) {
    color=[0,0,0,1];
    pushMatrix(matrixStack, matrix);
    matrix=mat4.scale(matrix,[0.02,0.025,1]);
    drawSquare(color,matrix);
    matrix=popMatrix(matrixStack);

    pushMatrix(matrixStack, matrix);
    matrix=mat4.rotate(matrix,degToRad(16+deg2),[0,0,1]);
    matrix=mat4.translate(matrix,[0.09,0.01,0]);
    matrix=mat4.scale(matrix,[0.2,0.02,1]);
    drawTriangle(color,matrix);
    matrix=popMatrix(matrixStack);

    pushMatrix(matrixStack, matrix);
    matrix=mat4.rotate(matrix,degToRad(-16-deg2),[0,0,1]);
    matrix=mat4.translate(matrix,[-0.09,0.01,0]);
    matrix=mat4.scale(matrix,[0.2,0.02,1]);
    drawTriangle(color,matrix);
    matrix=popMatrix(matrixStack);
}

function drawBoat(matrix) {
    //flag
    color = [0.828,0.343,0.144,1];
    pushMatrix(matrixStack, matrix);   
    matrix=mat4.translate(matrix,[0.07,0.28,0]);
    matrix=mat4.rotate(matrix,degToRad(30),[0,0,1]); 
    matrix=mat4.scale(matrix,[0.3,0.25,1]);
    drawTriangle(color,matrix);
    matrix=popMatrix(matrixStack);
    //thread
    color = [0.0, 0.0, 0, 1];
    pushMatrix(matrixStack, matrix);   
    matrix=mat4.translate(matrix,[-0.08,0.2,0]);
    matrix=mat4.rotate(matrix,degToRad(-23),[0,0,1]); 
    matrix=mat4.scale(matrix,[0.005,0.4,1]);
    drawSquare(color,matrix);
    matrix=popMatrix(matrixStack);
    //pole
    pushMatrix(matrixStack, matrix);
    matrix=mat4.translate(matrix,[0,0.2,0]);
    matrix=mat4.scale(matrix,[0.016,0.4,1]);
    drawSquare(color,matrix);
    matrix=popMatrix(matrixStack);
    //base
    pushMatrix(matrixStack, matrix);
    color = [0.785, 0.789, 0.796, 1];
    matrix=mat4.scale(matrix,[1.2,0.4,1]);
    matrix=mat4.rotate(matrix,degToRad(180),[0,0,1]);
    drawTrapezium(color,matrix);
    matrix=popMatrix(matrixStack);
}

function drawCloud(matrix) {
    color=[1,1,1,1];
    pushMatrix(matrixStack, matrix);   
    // matrix=mat4.translate(matrix,[-0.08,0.2,0]);
    // matrix=mat4.rotate(matrix,degToRad(-23),[0,0,1]); 
    matrix=mat4.scale(matrix,[0.5,0.3,1]);
    drawCircle(color,matrix);
    matrix=popMatrix(matrixStack);

    pushMatrix(matrixStack, matrix);
    matrix=mat4.translate(matrix,[0.3,-0.03,0]);
    matrix=mat4.scale(matrix,[0.4,0.2,1]);
    drawCircle(color,matrix);
    matrix=popMatrix(matrixStack);

    pushMatrix(matrixStack, matrix);
    matrix=mat4.translate(matrix,[-0.3,-0.03,0]);
    matrix=mat4.scale(matrix,[0.4,0.2,1]);
    drawCircle(color,matrix);
    matrix=popMatrix(matrixStack);

    pushMatrix(matrixStack, matrix);
    matrix=mat4.translate(matrix,[0.5,-0.03,0]);
    matrix=mat4.scale(matrix,[0.2,0.1,1]);
    drawCircle(color,matrix);
    matrix=popMatrix(matrixStack);

    pushMatrix(matrixStack, matrix);
    matrix=mat4.translate(matrix,[-0.5,-0.03,0]);
    matrix=mat4.scale(matrix,[0.2,0.1,1]);
    drawCircle(color,matrix);
    matrix=popMatrix(matrixStack);
    
}

function drawGrass(matrix) {
    color = [0.164,0.39,0.097,1];
    pushMatrix(matrixStack, matrix);
    matrix=mat4.translate(matrix,[0.2,-0.03,0]);
    matrix=mat4.scale(matrix,[0.25,0.2,1]);
    drawCircle(color,matrix);
    matrix=popMatrix(matrixStack);

    color = [0.3125,0.6875,0.2,1];
    pushMatrix(matrixStack, matrix);
    matrix=mat4.translate(matrix,[-0.2,-0.03,0]);
    matrix=mat4.scale(matrix,[0.25,0.2,1]);
    drawCircle(color,matrix);
    matrix=popMatrix(matrixStack);

    color = [0.26,0.59,0.164,1];
    pushMatrix(matrixStack, matrix);   
    // matrix=mat4.translate(matrix,[-0.08,0.2,0]);
    // matrix=mat4.rotate(matrix,degToRad(-23),[0,0,1]); 
    matrix=mat4.scale(matrix,[0.4,0.27,1]);
    drawCircle(color,matrix);
    matrix=popMatrix(matrixStack);
    
}

////////////////////////////////////////////////////////////////////////
function drawScene() {
    if (animation) {
        window.cancelAnimationFrame(animation);
    }
    var animate = function() {
    gl.viewport(0, 0, gl.viewportWidth, gl.viewportHeight);
    if(glob_flag=="sv" && day_view==1){
        gl.clearColor(0.35, 0.769, 0.992, 1.0);
    }
    else if(glob_flag=="sv" && night_view==1) {
      gl.clearColor(0,0,0, 1.0);
    }
    else gl.clearColor(1, 1, 1, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    // initialize the model matrix to identity matrix
    mat4.identity(mMatrix);
    pushMatrix(matrixStack,mMatrix);
    //----------------------------scene--------------------------------
    deg0 +=2;
    deg1+=0.8;
    if(flag1==0) {
        dist=dist+0.002;
    }
    else {
        dist=dist-0.002;
    }
    if(dist>1.6) {
        flag1=1;
    }
    if(dist<=0) {
        flag1=0;
    }
    //bird
    if(flag2==0) {
      deg2+=0.2;
    }
    else {
      deg2-=0.2;
    }
    if(deg2>9){
      flag2=1;
    }
    if(deg2<-9){
      flag2=0;
    }
    //left mountain
    pushMatrix(matrixStack, mMatrix);
    mMatrix=mat4.translate(mMatrix,[-0.6,0.1,0]);
    mMatrix=mat4.scale(mMatrix,[1.6,1.6,1]);
    drawMountain(mMatrix);
    mMatrix = popMatrix(matrixStack);
    //right mountain
    pushMatrix(matrixStack, mMatrix);
    mMatrix=mat4.translate(mMatrix,[0.8,0.1,0]);
    mMatrix=mat4.scale(mMatrix,[1.2,1.2,1]);
    drawMountain(mMatrix,0);
    mMatrix = popMatrix(matrixStack);
    //central mountain
    pushMatrix(matrixStack, mMatrix);
    mMatrix=mat4.translate(mMatrix,[0,0.12,0]);
    mMatrix=mat4.scale(mMatrix,[2,2,1]);
    drawMountain(mMatrix);
    mMatrix = popMatrix(matrixStack);
    
    //green strip below mountain
    pushMatrix(matrixStack, mMatrix);
    color = [0.4, 0.882, 0.539, 1];
    mMatrix=mat4.translate(mMatrix,[0,-0.96,0]);
    mMatrix=mat4.scale(mMatrix,[2,2,1]);
    drawSquare(color,mMatrix);
    mMatrix = popMatrix(matrixStack);
    //path
    pushMatrix(matrixStack, mMatrix);
    color=[0.468,0.69,0.28,1];
    mMatrix=mat4.translate(mMatrix,[0.3,-0.7,0]);
    mMatrix=mat4.scale(mMatrix,[1.6,1.6,1]);
    mMatrix=mat4.rotate(mMatrix,degToRad(40),[0,0,1]);
    drawTriangle(color,mMatrix);
    mMatrix = popMatrix(matrixStack);
    //River
    pushMatrix(matrixStack, mMatrix);
    mMatrix=mat4.translate(mMatrix,[0,-0.11,0]);
    drawRiver(mMatrix);
    mMatrix = popMatrix(matrixStack);
    //right Tree
    pushMatrix(matrixStack, mMatrix);
    mMatrix=mat4.translate(mMatrix,[0.8,0.38,0]);
    mMatrix=mat4.scale(mMatrix,[1.1,1.2,1]);
    drawTree(mMatrix);
    mMatrix = popMatrix(matrixStack);
    //middle Tree
    pushMatrix(matrixStack, mMatrix);
    mMatrix=mat4.translate(mMatrix,[0.56,0.44,0]);
    mMatrix=mat4.scale(mMatrix,[1.2,1.4,1]);
    drawTree(mMatrix);
    mMatrix = popMatrix(matrixStack);
    //left Tree
    pushMatrix(matrixStack, mMatrix);
    mMatrix=mat4.translate(mMatrix,[0.3,0.32,0]);
    drawTree(mMatrix);
    mMatrix = popMatrix(matrixStack);
    //boat
    pushMatrix(matrixStack, mMatrix);
    mMatrix=mat4.translate(mMatrix,[-0.8+dist,-0.1,0]);
    mMatrix=mat4.scale(mMatrix,[0.7,0.66,1]);
    drawBoat(mMatrix);
    mMatrix = popMatrix(matrixStack);
    //right windmill
    pushMatrix(matrixStack, mMatrix);
    mMatrix=mat4.translate(mMatrix,[0.6,0.04,0]);
    mMatrix=mat4.scale(mMatrix,[0.6,0.6,1]);
    drawWindMill(mMatrix,deg0);
    mMatrix = popMatrix(matrixStack);
    //left windmill
    pushMatrix(matrixStack, mMatrix);
    mMatrix=mat4.translate(mMatrix,[-0.5,0.04,0]);
    mMatrix=mat4.scale(mMatrix,[0.6,0.6,1]);
    drawWindMill(mMatrix,deg0);
    mMatrix = popMatrix(matrixStack);
    //house right grass
    pushMatrix(matrixStack, mMatrix);
    mMatrix=mat4.translate(mMatrix,[-0.26,-0.52,0]);
    mMatrix=mat4.scale(mMatrix,[0.6,0.6,1]);
    drawGrass(mMatrix);
    mMatrix = popMatrix(matrixStack);
    //house left grass
    pushMatrix(matrixStack, mMatrix);
    mMatrix=mat4.translate(mMatrix,[-0.87,-0.54,0]);
    mMatrix=mat4.scale(mMatrix,[0.5,0.5,1]);
    drawGrass(mMatrix);
    mMatrix = popMatrix(matrixStack);
    
    //rightmost grass
    pushMatrix(matrixStack, mMatrix);
    mMatrix=mat4.translate(mMatrix,[0.96,-0.46,0]);
    mMatrix=mat4.scale(mMatrix,[0.8,0.7,1]);
    drawGrass(mMatrix);
    mMatrix = popMatrix(matrixStack);
    //house
    pushMatrix(matrixStack, mMatrix);
    mMatrix=mat4.translate(mMatrix,[-0.6,-0.29,0]);
    mMatrix=mat4.scale(mMatrix,[1,1,1]);
    drawHouse(mMatrix);
    mMatrix = popMatrix(matrixStack);
    //sun
    if(night_view==1) {
      pushMatrix(matrixStack, mMatrix);
      mMatrix=mat4.translate(mMatrix,[-0.7,0.8,0]);
      mMatrix=mat4.scale(mMatrix,[0.8,0.8,1]);
      drawMoon(mMatrix,deg1);
      mMatrix = popMatrix(matrixStack);
    }
    else {
      pushMatrix(matrixStack, mMatrix);
      mMatrix=mat4.translate(mMatrix,[-0.7,0.8,0]);
      mMatrix=mat4.scale(mMatrix,[0.8,0.8,1]);
      drawSun(mMatrix,deg1);
      mMatrix = popMatrix(matrixStack);
    }
    //cloud
    if(day_view==1) {
      pushMatrix(matrixStack, mMatrix);
      mMatrix=mat4.translate(mMatrix,[-0.8,0.54,0]);
      mMatrix=mat4.scale(mMatrix,[0.8,0.8,1]);
      drawCloud(mMatrix);
      mMatrix = popMatrix(matrixStack);
    }
    
    //bird
    pushMatrix(matrixStack, mMatrix);
    mMatrix=mat4.translate(mMatrix,[0.2,0.58,0]);
    mMatrix=mat4.scale(mMatrix,[0.5,0.5,1]);
    drawBird(mMatrix,deg2);
    mMatrix = popMatrix(matrixStack);
    //bird
    pushMatrix(matrixStack, mMatrix);
    mMatrix=mat4.translate(mMatrix,[0.38,0.78,0]);
    mMatrix=mat4.scale(mMatrix,[0.4,0.4,1]);
    drawBird(mMatrix,deg2);
    mMatrix = popMatrix(matrixStack);
    //bird
    pushMatrix(matrixStack, mMatrix);
    mMatrix=mat4.translate(mMatrix,[-0.12,0.68,0]);
    mMatrix=mat4.scale(mMatrix,[0.44,0.44,1]);
    drawBird(mMatrix,deg2);
    mMatrix = popMatrix(matrixStack);
    //bird
    pushMatrix(matrixStack, mMatrix);
    mMatrix=mat4.translate(mMatrix,[0.02,0.8,0]);
    mMatrix=mat4.scale(mMatrix,[0.3,0.3,1]);
    drawBird(mMatrix,deg2);
    mMatrix = popMatrix(matrixStack);
    //bird
    pushMatrix(matrixStack, mMatrix);
    mMatrix=mat4.translate(mMatrix,[0.14,0.88,0]);
    mMatrix=mat4.scale(mMatrix,[0.2,0.2,1]);
    drawBird(mMatrix,deg2);
    mMatrix = popMatrix(matrixStack);

    if(night_view==1) {
      pushMatrix(matrixStack, mMatrix);
      mMatrix=mat4.translate(mMatrix,[0.0,0.58,0]);
      drawStar(mMatrix);
      mMatrix = popMatrix(matrixStack);
      pushMatrix(matrixStack, mMatrix);
      mMatrix=mat4.translate(mMatrix,[0.2,0.6,0]);
      drawStar(mMatrix);
      mMatrix = popMatrix(matrixStack);
      pushMatrix(matrixStack, mMatrix);
      mMatrix=mat4.translate(mMatrix,[0.4,0.9,0]);
      drawStar(mMatrix);
      mMatrix = popMatrix(matrixStack);

      pushMatrix(matrixStack, mMatrix);
      mMatrix=mat4.translate(mMatrix,[-0.4,0.4,0]);
      drawStar(mMatrix);
      mMatrix = popMatrix(matrixStack);
      pushMatrix(matrixStack, mMatrix);
      mMatrix=mat4.translate(mMatrix,[-0.5,0.8,0]);
      drawStar(mMatrix);
      mMatrix = popMatrix(matrixStack);
      pushMatrix(matrixStack, mMatrix);
      mMatrix=mat4.translate(mMatrix,[-0.3,0.7,0]);
      drawStar(mMatrix);
      mMatrix = popMatrix(matrixStack);
    }
    //car
    pushMatrix(matrixStack, mMatrix);
    mMatrix=mat4.translate(mMatrix,[-0.5+dis_car,-0.7+view_car,0]);
    mMatrix=mat4.scale(mMatrix,[0.8-view_car,0.8-view_car,1]);
    drawCar(mMatrix);
    mMatrix = popMatrix(matrixStack);
    //bottomost grass
    pushMatrix(matrixStack, mMatrix);
    mMatrix=mat4.translate(mMatrix,[-0.06,-1.03,0]);
    mMatrix=mat4.scale(mMatrix,[0.96,0.9,1]);
    drawGrass(mMatrix);
    mMatrix = popMatrix(matrixStack);

    animation = window.requestAnimationFrame(animate);
    }
    animate();
}

function onKeyPress(event) {
  var keyCode = event.keyCode;

  switch (keyCode) {
    case 68: //'d'
    if(dis_car<1.3)
    dis_car+=0.01;
      break;
    case 39: //'right arrow'
    if(dis_car<1.3)
    dis_car+=0.01;
      break;
    case 65: //'a'
    if(dis_car>-0.3)
      dis_car-=0.01;
      break;
    case 37: //left arrow
    if(dis_car>-0.3)
      dis_car-=0.01;
      break;
    case 87: //'w'
    if(view_car<0.1)
    view_car+=0.01;
      break;
    case 38: //up arrow
    if(view_car<0.1)
    view_car+=0.01;
      break;
    case 83: //'s'
    if(view_car>-0.1)
    view_car-=0.01;
      break;
    case 40: //down arrow
    if(view_car>-0.1)
    view_car-=0.01;
      break;
    case 78: // 'n'
      night_view=1;
      day_view=0;
      break;
    case 77: // 'm'
      day_view=1;
      night_view=0;
      break;
  }
  animate();
}

// This is the entry point from the html
function webGLStart() {
    var canvas = document.getElementById("examplePrimitiveRender");
    document.addEventListener("keydown", onKeyPress, false);
    initGL(canvas);
    shaderProgram = initShaders();

    //get locations of attributes declared in the vertex shader
    const aPositionLocation = gl.getAttribLocation(shaderProgram, "aPosition");

    uMMatrixLocation = gl.getUniformLocation(shaderProgram, "uMMatrix");

    //enable the attribute arrays
    gl.enableVertexAttribArray(aPositionLocation);

    uColorLoc = gl.getUniformLocation(shaderProgram, "color");

    initSquareBuffer();
    initTriangleBuffer();
    initCircleBuffer();
    drawScene();
}

