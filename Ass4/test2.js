////////////////////////////////////////////////////////////////////////
// A WebGL program to show texture mapping on a sphere..

var gl;
var canvas;
var matrixStack = [];
var flagMap=new Map();

var zAngle = 0.0;
var yAngle = 0.0;
var prevMouseX = 0.0;
var prevMouseY = 0.0;
var aPositionLocation;
var aTexCoordLocation;
var uVMatrixLocation;
var uMMatrixLocation;
var uPMatrixLocation;

var vMatrix = mat4.create(); // view matrix
var mMatrix = mat4.create(); // model matrix
var pMatrix = mat4.create(); //projection matrix

var spBuf;
var spIndexBuf;
var spNormalBuf;
var spTexBuf;

var spVerts = [];
var spIndicies = [];
var spNormals = [];
var spTexCoords = [];

var uTextureLocation;
var uTexture1Location;
var sampleTexture;
var sampleTexture1;
var textureFile = "sample_Textures/nature_4.jpg";
var textureFile1 = "sample_Textures/woods_alpha.png";

var flag=0;
var uflag;
var ablend=0;
var uablend;
var trans=0;
var utrans;

var eyePos = [0.0, 0.0, 1.85]; // camera/eye position
var xCam = 0;
var yCam = 0;
var zCam = 0;
var width=1;
var height=1;
var uwidth;
var uheight;
var contrast=0;
var ucontrast;
var bright=0;
var ubright;
var saturation=0;
var usaturation;
var factor=1.0;
var ufactor;
var intense=5;
var uintense;

//////////////////////////////////////////////////////////////////////////
const vertexShaderCode = `#version 300 es
in vec3 aPosition;
in vec2 aTexCoords;

uniform mat4 uMMatrix;
uniform mat4 uPMatrix;
uniform mat4 uVMatrix;

out vec2 fragTexCoord;

void main() {
  mat4 projectionModelView;
	projectionModelView=uPMatrix*uVMatrix*uMMatrix;

  fragTexCoord = aTexCoords;

  gl_Position =  projectionModelView * vec4(aPosition,1.0);
}`;

const fragShaderCode = `#version 300 es
precision highp float;

out vec4 fragColor;
in vec2 fragTexCoord;
uniform sampler2D imageTexture;
uniform sampler2D imageTexture1;
uniform float width;
uniform float height;
uniform float contrast;
uniform float bright;
uniform float saturation;
uniform float factor;
uniform float intense;
uniform int flag;
uniform int ablend;
uniform int trans;
void main() {
  vec3 textureColor =  texture(imageTexture, fragTexCoord).rgb;
  vec4 textureColor1 =  texture(imageTexture1, fragTexCoord).rgba;
  float alpha=textureColor1.a;
  //-------------------------------Normal-------------------------
  if(flag==0) {
    if(ablend==1)
      fragColor=vec4(alpha*(textureColor1.rgb)+(1.0-alpha)*textureColor,1.0);
    else
    fragColor=vec4(textureColor,1.0);
  }

  //---------------------------grayColor----------------------
  else if(flag==1) {
    vec3 gray= vec3(0.2126, 0.7152, 0.0722);
    float col=dot(textureColor,gray);
    float col1=dot(textureColor1.rgb,gray);
    if(ablend==1)
      col=alpha*col1+(1.0-alpha)*col;
    fragColor = vec4(col,col,col,1.0);
  }

  //---------------------------Sepia--------------------------
  else if(flag==2) {
    float sepiaR = 0.393*textureColor.r + 0.769*textureColor.g + 0.189*textureColor.b;
    float sepiaG = 0.349*textureColor.r + 0.686*textureColor.g + 0.168*textureColor.b;
    float sepiaB = 0.272*textureColor.r + 0.534*textureColor.g + 0.131*textureColor.b;
    if(ablend==1) {
      float sepiaR1 = 0.393*textureColor1.r + 0.769*textureColor1.g + 0.189*textureColor1.b;
      float sepiaG1 = 0.349*textureColor1.r + 0.686*textureColor1.g + 0.168*textureColor1.b;
      float sepiaB1 = 0.272*textureColor1.r + 0.534*textureColor1.g + 0.131*textureColor1.b;
      sepiaR=alpha*sepiaR1+(1.0-alpha)*sepiaR;
      sepiaG=alpha*sepiaG1+(1.0-alpha)*sepiaG;
      sepiaB=alpha*sepiaB1+(1.0-alpha)*sepiaB;
    }
    fragColor = vec4(sepiaR,sepiaG,sepiaB,1.0);
  }

  //-----------------------------Contrast------------------------
  else if(flag==3) {
    vec3 col=0.5 + (contrast + 1.0) * (textureColor.rgb - 0.5);
    if(ablend==1) {
      vec3 col1=0.5 + (contrast + 1.0) * (textureColor1.rgb - 0.5);
      col=alpha*col1+(1.0-alpha)*col;
    }
    fragColor = vec4(col,1.0);
  }
  
  //-------------------------------Brightness------------------------
  else if (flag==4) {
    if(ablend==1)
      fragColor = vec4((alpha*textureColor1.rgb+(1.0-alpha)*textureColor.rgb + bright),1.0);
    else
    fragColor = vec4((textureColor.rgb + bright),1.0);
  }

  //-------------------------------Negatives------------------------
  else if (flag==11) {
    if(ablend==1)
      fragColor = vec4((1.0-(alpha*(textureColor1.rgb)+(1.0-alpha)*textureColor)),1.0);
    else
      fragColor = vec4((1.0-textureColor),1.0);
  }

  //-------------------------------Saturation------------------------
  else if (flag==12) {
    vec3 gray= vec3(0.2126, 0.7152, 0.0722);
    float col=dot(textureColor,gray);
    float col1=dot(textureColor1.rgb,gray);
    vec4 grayscaleColor;
    if(ablend==1)
      col=alpha*col1+(1.0-alpha)*col;
    grayscaleColor = vec4(col,col,col,1.0);
  
    if(ablend==1)
      fragColor = vec4(mix(grayscaleColor.rgb, alpha*(textureColor1.rgb)+(1.0-alpha)*textureColor, 1.0 + saturation),1.0);
    else
      fragColor = vec4(mix(grayscaleColor.rgb, textureColor, 1.0 + saturation),1.0);
  }

  //--------------------------------------kernel--------------------------
  else {
    vec2 offset[9];
    float kernel[9];
    int i=0;
    int j=0;
    float val=1.0;
    float count=0.0;
    float step_w = (1.0/width);
    float step_h = (1.0/height);
    // float factor = 2.0*(max(width,height)/500.0);
    // float factor=1.0;

    offset[0] = vec2(-step_w, -step_h);  // bottom-left
    offset[1] = vec2(0.0, -step_h);      // bottom
    offset[2] = vec2(step_w, -step_h);       // bottom-right
  
    offset[3] = vec2(-step_w, 0.0);      // left
    offset[4] = vec2(0.0, 0.0);          // center
    offset[5] = vec2(step_w, 0.0);       // right
  
    offset[6] = vec2(-step_w, step_h);       // top-leftt
    offset[7] = vec2(0.0, step_h);       // top
    offset[8] = vec2(step_w, step_h);        // top-right
  
    //--------------------------------Gradient edges---------------------------
    if(flag==7) {
      vec3 up = texture(imageTexture, fragTexCoord + offset[7]).rgb;
      vec3 down = texture(imageTexture, fragTexCoord + offset[1]).rgb;
      vec3 right = texture(imageTexture, fragTexCoord + offset[5]).rgb;
      vec3 left = texture(imageTexture, fragTexCoord + offset[3]).rgb;
      vec3 dy=(up-down)*0.5;
      vec3 dx=(right-left)*0.5;
      vec3 gradientMag=(factor)*sqrt(dx*dx+dy*dy);
      fragColor=vec4(gradientMag,1.0);
      return;
    }
    //-----------------------------------Pencil-Sketch---------------------------
    else if(flag==9) {
      vec3 up = texture(imageTexture, fragTexCoord + offset[7]).rgb;
      vec3 down = texture(imageTexture, fragTexCoord + offset[1]).rgb;
      vec3 right = texture(imageTexture, fragTexCoord + offset[5]).rgb;
      vec3 left = texture(imageTexture, fragTexCoord + offset[3]).rgb;
      vec3 dy=(up-down)*0.5;
      vec3 dx=(right-left)*0.5;
      vec3 gradientMag=1.0-factor*sqrt(dx*dx+dy*dy);
    
      vec3 gray= vec3(0.2126, 0.7152, 0.0722);
      float col=dot(gradientMag,gray);
      fragColor = vec4(col,col,col,1.0);
      return;
    }
    //-----------------------------------Smooth-----------------------------------
    else if(flag==5) {
      kernel[0] = val;     kernel[1] = val;    kernel[2] = val;
      kernel[3] = val;     kernel[4] = 1.0;    kernel[5] = val;
      kernel[6] = val;     kernel[7] = val;    kernel[8] = val;
    }
    //----------------------------------Sharpening----------------------------------
    else if(flag==6) {
      kernel[0] = 0.0;     kernel[1] = -1.0;    kernel[2] = 0.0;
      kernel[3] = -1.0;    kernel[4] = intense;     kernel[5] = -1.0;
      kernel[6] = 0.0;     kernel[7] = -1.0;    kernel[8] = 0.0;
    }
    //-----------------------------------Laplacian edges---------------------------
    else if(flag==8) {
      kernel[0] = 0.0;     kernel[1] = -1.0;    kernel[2] = 0.0;
      kernel[3] = -1.0;    kernel[4] = 4.0;     kernel[5] = -1.0;
      kernel[6] = 0.0;     kernel[7] = -1.0;    kernel[8] = 0.0;

      // kernel[0] = -1.0;     kernel[1] = -1.0;    kernel[2] = -1.0;
      // kernel[3] = -1.0;    kernel[4] = 8.0;     kernel[5] = -1.0;
      // kernel[6] = -1.0;     kernel[7] = -1.0;    kernel[8] = -1.0;
    }  
    //----------------------------------Gaussian Blur-----------------------------
    else if(flag==10) {
      kernel[0] = 1.0;     kernel[1] = 2.0;    kernel[2] = 1.0;
      kernel[3] = 2.0;     kernel[4] = 4.0;    kernel[5] = 2.0;
      kernel[6] = 1.0;     kernel[7] = 2.0;    kernel[8] = 1.0;
    }
    //----------------------------------Emmbossing-----------------------------
    else if(flag==13 && trans==0) {
      kernel[0] = -3.0;     kernel[1] = -1.0;    kernel[2] = 0.0;
      kernel[3] = -1.0;     kernel[4] = 3.0*intense-11.0;    kernel[5] = 1.0;
      kernel[6] = 0.0;     kernel[7] = 1.0;    kernel[8] = 3.0;
    }
    else if(flag==13 && trans==1) {
      kernel[0] = 0.0;     kernel[1] = -1.0;    kernel[2] = 3.0;
      kernel[3] = -1.0;     kernel[4] = 3.0*intense-11.0;    kernel[5] = 1.0;
      kernel[6] = -3.0;     kernel[7] = 1.0;    kernel[8] = 0.0;
    }
    vec3 sum = vec3(0.0);

    for( i=0; i<9; i++ ) {
      if((fragTexCoord + offset[i]).x<0.0) {
        sum+=0.0;
        // count+=kernel[i]*factor;
        if(flag==8){
          sum = vec3(0.0);
          break;
        }
      }
      else if((fragTexCoord + offset[i]).y<0.0){
        sum+=0.0;
        // count+=kernel[i]*factor;
        if(flag==8){
          sum = vec3(0.0);
          break;
        }
      }
      else if((fragTexCoord + offset[i]).x>1.0){
        sum+=0.0;
        // count+=kernel[i]*factor;
        if(flag==8){
          sum = vec3(0.0);
          break;
        }
      }
      else if((fragTexCoord + offset[i]).y>1.0){
        sum+=0.0;
        // count+=kernel[i]*factor;
        if(flag==8){
          sum = vec3(0.0);
          break;
        }
      }
      else{
        vec3 tmp = texture(imageTexture, fragTexCoord + offset[i]).rgb;
        sum += tmp * kernel[i]*factor;
        count+=kernel[i]*factor;
      }
    }
    if(count>0.0){
      sum /= count;
    }
    fragColor = vec4(sum,1.0);
  }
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

  // check for compiiion and linking status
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
    height=canvas.height;
    width=canvas.width;
  } catch (e) {}
  if (!gl) {
    alert("WebGL initialization failed");
  }
}

function degToRad(degrees) {
  return (degrees * Math.PI) / 180;
}

function initSquareBuffer() {
  // buffer for point locations
  // const sqVertices = new Float32Array([
  //   -0.5, -0.5, 0.5, -0.5, 0.5, 0.5, -0.5, 0.5,
  // ]);
  const sqVertices = new Float32Array([
    -1, -1, 1, -1, 1, 1, -1, 1,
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

  var texCoords = [
    0.0, 0.0, 1.0, 0.0, 1.0, 1.0, 0.0, 1.0,
  ];
  sqVertexTextureBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, sqVertexTextureBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(texCoords), gl.STATIC_DRAW);
  sqVertexTextureBuffer.itemSize = 2;
  sqVertexTextureBuffer.numItems = texCoords.length / 2;

  var normals = [
    // Front face
    0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0,
  ];
  sqVertexNormalBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, sqVertexNormalBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(normals), gl.STATIC_DRAW);
  sqVertexNormalBuffer.itemSize = 3;
  sqVertexNormalBuffer.numItems = normals.length / 3;
}

function drawSquare(color) {
  gl.bindBuffer(gl.ARRAY_BUFFER, sqVertexPositionBuffer);
  gl.vertexAttribPointer(
    aPositionLocation,
    sqVertexPositionBuffer.itemSize,
    gl.FLOAT,
    false,
    0,
    0
  );

  gl.bindBuffer(gl.ARRAY_BUFFER, sqVertexTextureBuffer);
  gl.vertexAttribPointer(
    aTexCoordLocation,
    sqVertexTextureBuffer.itemSize,
    gl.FLOAT,
    false,
    0,
    0
  );

  // Draw elementary arrays - triangle indices
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, sqVertexIndexBuffer);

  gl.uniformMatrix4fv(uMMatrixLocation, false, mMatrix);
  gl.uniformMatrix4fv(uVMatrixLocation, false, vMatrix);
  gl.uniformMatrix4fv(uPMatrixLocation, false, pMatrix);
  gl.uniform1f(uwidth,width);
  gl.uniform1f(uheight,height);
  gl.uniform1f(ucontrast,contrast);
  gl.uniform1f(ubright,bright);
  gl.uniform1f(usaturation,saturation);
  gl.uniform1f(ufactor,factor);
  gl.uniform1f(uintense,intense);
  gl.uniform1i(uflag,flag);
  gl.uniform1i(uablend,ablend);
  gl.uniform1i(utrans,trans);
  // for texture binding
  gl.activeTexture(gl.TEXTURE0); // set texture unit 0 to use
  gl.bindTexture(gl.TEXTURE_2D, sampleTexture); // bind the texture object to the texture unit
  gl.uniform1i(uTextureLocation, 0); // pass the texture unit to the shader

  gl.activeTexture(gl.TEXTURE1); // set texture unit 0 to use
  gl.bindTexture(gl.TEXTURE_2D, sampleTexture1); // bind the texture object to the texture unit
  gl.uniform1i(uTexture1Location, 1); // pass the texture unit to the shader

  gl.drawElements(gl.TRIANGLES, sqVertexIndexBuffer.numItems, gl.UNSIGNED_SHORT, 0);
}


//////////////////////////////////////////////////////////////////////
//The main drawing routine
function drawScene() {
  gl.viewport(0, 0, gl.viewportWidth, gl.viewportHeight);
  gl.clearColor(0.808, 0.91, 0.87, 1.0);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST);

  //set up the model matrix
  mat4.identity(mMatrix);

  // set up the view matrix, multiply into the modelview matrix
  mat4.identity(vMatrix);
  vMatrix = mat4.lookAt(eyePos, [xCam, yCam, zCam], [0, 1, 0], vMatrix);

  //set up projection matrix
  mat4.identity(pMatrix);
  mat4.perspective(60, 1.0, 0.01, 1000, pMatrix);

  // global rotation, controlled by mouse
  mMatrix = mat4.rotate(mMatrix, degToRad(zAngle), [0, 1, 0]);
  mMatrix = mat4.rotate(mMatrix, degToRad(yAngle), [1, 0, 0]);

  // draw the texture mapped sphere
  pushMatrix(matrixStack, mMatrix);
  color = [1.0, 1.0, 0.0, 1.0];
  drawSquare(color);
  mMatrix = popMatrix(matrixStack);
}

// This is the entry point from the html
function webGLStart() {
  canvas = document.getElementById("canvas");

  initGL(canvas);
  shaderProgram = initShaders();

  //get locations of attributes declared in the vertex shader
  aPositionLocation = gl.getAttribLocation(shaderProgram, "aPosition");
  aTexCoordLocation = gl.getAttribLocation(shaderProgram, "aTexCoords");

  uMMatrixLocation = gl.getUniformLocation(shaderProgram, "uMMatrix");
  uPMatrixLocation = gl.getUniformLocation(shaderProgram, "uPMatrix");
  uVMatrixLocation = gl.getUniformLocation(shaderProgram, "uVMatrix");

  //texture location in shader
  uTextureLocation = gl.getUniformLocation(shaderProgram, "imageTexture");
  uTexture1Location = gl.getUniformLocation(shaderProgram, "imageTexture1");
  uwidth=gl.getUniformLocation(shaderProgram, "width");
  uheight=gl.getUniformLocation(shaderProgram, "height");
  ucontrast=gl.getUniformLocation(shaderProgram, "contrast");
  ubright=gl.getUniformLocation(shaderProgram, "bright");
  usaturation=gl.getUniformLocation(shaderProgram, "saturation");
  ufactor=gl.getUniformLocation(shaderProgram, "factor");
  uintense=gl.getUniformLocation(shaderProgram, "intense");
  uflag=gl.getUniformLocation(shaderProgram, "flag");
  uablend=gl.getUniformLocation(shaderProgram, "ablend");
  utrans=gl.getUniformLocation(shaderProgram, "trans");
  //enable the attribute arrays
  gl.enableVertexAttribArray(aPositionLocation);
  gl.enableVertexAttribArray(aTexCoordLocation);

  //initialize buffers for the square
  initSquareBuffer();
  var cont1 = document.getElementById("img");
  cont1.oninput = function() {
    const file=this.files[0];
    const reader = new FileReader();
    reader.onload=function(event) {
      var texture=gl.createTexture();
      texture.img=new Image();
      texture.img.src=event.target.result;
      texture.img.onload=function() {
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1); // use it to flip Y if needed
        gl.texImage2D(
          gl.TEXTURE_2D, // 2D texture
          0, // mipmap level
          gl.RGBA, // internal format
          gl.RGBA, // format
          gl.UNSIGNED_BYTE, // type of data
          texture.img // array or <img>
        );

        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(
          gl.TEXTURE_2D,
          gl.TEXTURE_MIN_FILTER,
          gl.LINEAR_MIPMAP_LINEAR
        );
        sampleTexture=texture;
        // drawScene();
      }
    }
    reader.readAsDataURL(file);
  }
  cont1 = document.getElementById("img1");
  cont1.oninput = function() {
    const file=this.files[0];
    const reader = new FileReader();
    reader.onload=function(event) {
      var texture=gl.createTexture();
      texture.img=new Image();
      texture.img.src=event.target.result;
      texture.img.onload=function() {
        // sampleTexture=gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1); // use it to flip Y if needed
        gl.texImage2D(
          gl.TEXTURE_2D, // 2D texture
          0, // mipmap level
          gl.RGBA, // internal format
          gl.RGBA, // format
          gl.UNSIGNED_BYTE, // type of data
          texture.img // array or <img>
        );

        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(
          gl.TEXTURE_2D,
          gl.TEXTURE_MIN_FILTER,
          gl.LINEAR_MIPMAP_LINEAR
        );
        sampleTexture1=texture;
        // drawScene();
      }
    }
    reader.readAsDataURL(file);
  }
  
  cont1 = document.getElementById("3");
  cont1.oninput = function() {
    contrast=this.value/10;
    flag=3;
    drawScene();
  }
  cont1 = document.getElementById("4");
  cont1.oninput = function() {
    bright=this.value/10;
    flag=4;
    drawScene();
  }
  cont1 = document.getElementById("cont3");
  cont1.oninput = function() {
    factor=this.value/10;
    drawScene();
  }
  cont1 = document.getElementById("12");
  cont1.oninput = function() {
    saturation=this.value/10;
    flag=12;
    drawScene();
  }
  cont1 = document.getElementById("cont5");
  cont1.oninput = function() {
    intense=this.value/10;
    drawScene();
  }
  drawScene();
}

function myFunction(elem) {
  var checkBox = document.getElementById(elem.id);
  if (checkBox.checked == true){
    flagMap.set(flag.toString(),flag);
    flag=parseInt(elem.id);
  } 
  else {
    if(flagMap.size==0) {
      flag=0;
    }
    else {
      if(flagMap.has(elem.id)) {
        flagMap.delete(elem.id);
      }
      else {
        var key,value;
        for ( [key, value] of flagMap);
        flag=value;
        flagMap.delete(key);
      }
    }
  }
  drawScene();
}

function Rst(elem) {
  flag=0;
  ablend=0;
  trans=0;
  contrast=0;
  bright=0;
  saturation=0;
  factor=1.0;
  intense=5;
  flagMap.clear();
  document.getElementById("1").checked=0;
  document.getElementById("2").checked=0;
  document.getElementById("5").checked=0;
  document.getElementById("6").checked=0;
  document.getElementById("7").checked=0;
  document.getElementById("8").checked=0;
  document.getElementById("9").checked=0;
  document.getElementById("10").checked=0;
  document.getElementById("11").checked=0;
  document.getElementById("13").checked=0;
  document.getElementById("3").value=0;
  document.getElementById("4").value=0;
  document.getElementById("12").value=0;
  document.getElementById("cont3").value=25;
  document.getElementById("cont5").value=50;
  document.getElementById("alpha").checked=false;
  document.getElementById("background").checked=false;
  document.getElementById("Main").checked=false;
  document.getElementById("Trans").checked=false;
  drawScene();
}

function fun2(elem) {
  if(elem.id=="alpha")
    ablend=1;
  else if(elem.id=="background")
    ablend=0;
  else if(elem.id=="Main")
    trans=0;
  else if(elem.id=="Trans")
    trans=1;
  drawScene();
}

function saveScreenshot() {
  drawScene();
  const canvas = document.getElementById("canvas"); 
  const link = document.createElement("a"); 
  link.href = canvas.toDataURL("image/png"); 
  link.download = "screenshot.png"; 
  link.click(); 
}