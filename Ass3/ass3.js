var gl;
var canvas;
var animation;
var buf;
var indexBuf;
var cubeNormalBuf;
var cubeTexBuf;
var spBuf;
var spIndexBuf;
var spNormalBuf;
var spTexBuf;
var aPositionLocation;
var aNormalLocation;
var aTexCoordLocation;
var uColorLocation;
var uEyePos;
var uLightLocation;
var uPMatrixLocation;
var uMMatrixLocation;
var uVMatrixLocation;
var uNMatrixLocation;
var uWNMatrixLocation;

var objVertexPositionBuffer;
var objVertexNormalBuffer;
var objVertexTextureBuffer;
var objVertexIndexBuffer;
var sqVertexTextureBuffer;
var sqVertexNormalBuffer;

var uDiffuseTermLocation;
input_JSON = "teapot.json";

var matrixStack = [];
var spVerts = [];
var spIndicies = [];
var spNormals = [];
var spTexCoords = [];

var uTextureLocation;
var uflag;
var sampleTexture_env,sampleTexture_cube,sampleTexture_table;
var textureFile_cube = "images/rcube.png";
var textureFile_table = "images/wood_texture.jpg";

var degree0 = 0.0;
var degree1 = 0.0;
var prevMouseX = 0.0;
var prevMouseY = 0.0;
var anim="on";

// initialize model, view, and projection matrices
var vMatrix = mat4.create(); // view matrix
var mMatrix = mat4.create(); // model matrix
var pMatrix = mat4.create(); // projection matrix
var nMatrix = mat4.create(); // normal transformation matrix
var wnMatrix = mat4.create(); //world normal projection matrix
var flag=0;
// specify camera/eye coordinate system parameters
var eyePos = [0.0, 1.0, 2.0];
// var eyePos = [0.0, 0.0, 3.0];
var COI = [0.0, 0.0, 0.0];
var viewUp = [0.0, 1.0, 0.0];

var lightLocation = [0.0, 2.0, 2.0];

var cubeMapPath="images/";
var posx,poy,posz,negx,negy,negz;
var posx_file = cubeMapPath.concat("posx.jpg");
var posy_file = cubeMapPath.concat("posy.jpg");
var posz_file = cubeMapPath.concat("posz.jpg");
var negx_file = cubeMapPath.concat("negx.jpg");
var negy_file = cubeMapPath.concat("negy.jpg");
var negz_file = cubeMapPath.concat("negz.jpg");

const vertexShaderCode_Phong = `#version 300 es
in vec3 aPosition;
in vec3 aNormal;
in vec2 aTexCoords;

uniform mat4 uMMatrix;
uniform mat4 uPMatrix;
uniform mat4 uVMatrix;
uniform mat4 uNMatrix;
uniform mat4 uWNMatrix;

out mat4 Vmatrix;
out vec3 normal;
out vec3 posInEyeSpace;
out vec3 v_worldPosition;
out vec3 v_worldNormal;
out vec2 fragTexCoord;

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
  fragTexCoord = aTexCoords;

  v_worldPosition=mat3(uMMatrix)*aPosition;
  v_worldNormal=mat3(uWNMatrix)*aNormal;
}`;

const fragShaderCode_Phong = `#version 300 es
precision highp float;

out vec4 fragColor;
in vec2 fragTexCoord;
in vec3 normal;
in mat4 Vmatrix;
in vec3 posInEyeSpace;

uniform sampler2D uTexture;
uniform samplerCube cubeMap;
uniform int flag;
uniform vec4 objColor;
uniform vec3 eyePos;
uniform vec3 lightLocation;

in vec3 v_worldPosition;
in vec3 v_worldNormal;
void main() {
  vec4 textureColor;
  vec3 worldNormal;
  vec3 eyeToSurfaceDir;
  vec3 directionReflection;
  vec4 cubeMapReflectCol;
  fragColor = vec4(0,0,0,1);
//-------------------environment mapping reflection--------------
  if(flag==0) {
    worldNormal=normalize(v_worldNormal);
    eyeToSurfaceDir=normalize(v_worldPosition-eyePos);
    directionReflection=reflect(eyeToSurfaceDir,worldNormal);
    cubeMapReflectCol=texture(cubeMap,directionReflection);
    fragColor=cubeMapReflectCol;
  }
  //-------------------environment mapping refraction--------------
  else if(flag==1) {
    textureColor =  texture(cubeMap, vec3(1,1,0)); 
    worldNormal=normalize(v_worldNormal);
    eyeToSurfaceDir=normalize(v_worldPosition-eyePos);
    directionReflection=refract(eyeToSurfaceDir,worldNormal,0.82);

    cubeMapReflectCol=texture(cubeMap,directionReflection);
    fragColor=cubeMapReflectCol;
  }
//---------------------itself texture-------------------------
  else if(flag==2) {
    vec4 textureColor =  texture(uTexture, fragTexCoord); 
    fragColor = textureColor;
  }
//---------------------itself texture + environment reflection--------------
  else if(flag==3) {
    vec4 textureColor =  texture(uTexture, fragTexCoord); 
    fragColor = textureColor;

    worldNormal=normalize(v_worldNormal);
    eyeToSurfaceDir=normalize(v_worldPosition-eyePos);
    directionReflection=reflect(eyeToSurfaceDir,worldNormal);
    cubeMapReflectCol=texture(cubeMap,directionReflection);
    fragColor=mix(fragColor,cubeMapReflectCol,0.5);
  }
//-------------------------phong + color + environment reflection----------
  else if(flag==4) {
    vec3 lightColor=vec3(1.0,1.0,1.0);
    vec3 L=normalize(vec3(Vmatrix*vec4(lightLocation,1.0))-posInEyeSpace);
    vec3 R=normalize(-reflect(L,normal));
    vec3 V=normalize(-posInEyeSpace);
    float cos_theta=max(dot(normal,L),0.0);
    vec3 ldiff=cos_theta*vec3(objColor);
    float cos_phi=max(dot(V,R),0.0);
    vec3 lspec=(pow(cos_phi,26.0))*lightColor;
    vec3 lamb=0.1*(vec3(objColor));

    worldNormal=normalize(v_worldNormal);
    eyeToSurfaceDir=normalize(v_worldPosition-eyePos);
    directionReflection=reflect(eyeToSurfaceDir,worldNormal);
    cubeMapReflectCol=texture(cubeMap,directionReflection);
    fragColor=mix(objColor,cubeMapReflectCol,0.5);
    fragColor=vec4(vec3(fragColor)+lspec+ldiff+lamb,1.0);
  }
}`;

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
  var vertexShader = vertexShaderSetup(vertexShaderCode_Phong);
  var fragmentShader = fragmentShaderSetup(fragShaderCode_Phong);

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

function drawSquare(mMatrix,color,tex_file) {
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

  gl.bindBuffer(gl.ARRAY_BUFFER, sqVertexTextureBuffer);
  gl.vertexAttribPointer(aTexCoordLocation, sqVertexTextureBuffer.itemSize, gl.FLOAT, false, 0, 0);

  gl.bindBuffer(gl.ARRAY_BUFFER, sqVertexNormalBuffer);
  gl.vertexAttribPointer(aNormalLocation, sqVertexNormalBuffer.itemSize, gl.FLOAT, false, 0, 0);

  // buffer for point indices
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, sqVertexIndexBuffer);

  gl.uniform4fv(uColorLocation, color);
  gl.uniform3fv(uEyePos,eyePos);
  gl.uniformMatrix4fv(uMMatrixLocation, false, mMatrix);
  gl.uniformMatrix4fv(uVMatrixLocation, false, vMatrix);
  gl.uniformMatrix4fv(uPMatrixLocation, false, pMatrix);
  gl.uniformMatrix4fv(uNMatrixLocation, false, nMatrix);
  gl.uniformMatrix4fv(uWNMatrixLocation, false, wnMatrix);
  gl.uniform3fv(uLightLocation, lightLocation);
  gl.uniform1i(uflag,flag);

  gl.activeTexture(gl.TEXTURE0); // set texture unit 0 to use
  gl.bindTexture(gl.TEXTURE_2D, tex_file); // bind the texture object to the texture unit
  gl.uniform1i(uTextureLocation, 0); // pass the texture unit to the shader


  gl.activeTexture(gl.TEXTURE2); // set texture unit 0 to use
  gl.bindTexture(gl.TEXTURE_2D, tex_file); // bind the texture object to the texture unit
  gl.uniform1i(uTextureLocation, 2); // pass the texture unit to the shader

  // now draw the square
  gl.drawElements(gl.TRIANGLES,sqVertexIndexBuffer.numItems,gl.UNSIGNED_SHORT,0);

}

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

    var texCoords = [
    // Front face
    0.0, 0.0, 1.0, 0.0, 1.0, 1.0, 0.0, 1.0,
    // Back face
    0.0, 0.0, 1.0, 0.0, 1.0, 1.0, 0.0, 1.0,
    // Top face
    0.0, 0.0, 1.0, 0.0, 1.0, 1.0, 0.0, 1.0,
    // Bottom face
    0.0, 0.0, 1.0, 0.0, 1.0, 1.0, 0.0, 1.0,
    // Right face
    0.0, 0.0, 1.0, 0.0, 1.0, 1.0, 0.0, 1.0,
    // Left face
    0.0, 0.0, 1.0, 0.0, 1.0, 1.0, 0.0, 1.0,
    ];
    cubeTexBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, cubeTexBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(texCoords), gl.STATIC_DRAW);
    cubeTexBuf.itemSize = 2;
    cubeTexBuf.numItems = texCoords.length / 2;
    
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

function drawCube(mMatrix,color,tex_file) {
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.vertexAttribPointer(aPositionLocation, buf.itemSize, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, cubeNormalBuf);
    gl.vertexAttribPointer(aNormalLocation, cubeNormalBuf.itemSize, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, cubeTexBuf);
    gl.vertexAttribPointer(aTexCoordLocation, cubeTexBuf.itemSize, gl.FLOAT, false, 0, 0);

    // draw elementary arrays - triangle indices
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuf);

    gl.uniform4fv(uColorLocation, color);
    gl.uniform3fv(uEyePos,eyePos);
    gl.uniformMatrix4fv(uMMatrixLocation, false, mMatrix);
    gl.uniformMatrix4fv(uVMatrixLocation, false, vMatrix);
    gl.uniformMatrix4fv(uPMatrixLocation, false, pMatrix);
    gl.uniformMatrix4fv(uNMatrixLocation, false, nMatrix);
    gl.uniformMatrix4fv(uWNMatrixLocation, false, wnMatrix);
    gl.uniform3fv(uLightLocation, lightLocation);
    gl.uniform1i(uflag,flag);

    gl.activeTexture(gl.TEXTURE0); // set texture unit 0 to use
    gl.bindTexture(gl.TEXTURE_CUBE_MAP, sampleTexture_env); // bind the texture object to the texture unit
    gl.uniform1i(ucubeMap, 0); // pass the texture unit to the shader

    gl.activeTexture(gl.TEXTURE1); // set texture unit 0 to use
    gl.bindTexture(gl.TEXTURE_2D, tex_file); // bind the texture object to the texture unit
    gl.uniform1i(uTextureLocation, 1); // pass the texture unit to the shader

    gl.drawElements(gl.TRIANGLES, indexBuf.numItems, gl.UNSIGNED_SHORT, 0);
    //gl.drawArrays(gl.LINE_STRIP, 0, buf.numItems); // show lines
    //gl.drawArrays(gl.POINTS, 0, buf.numItems); // show points
}

function initSphere(nslices, nstacks, radius) {
    for (var i = 0; i <= nslices; i++) {
      var angle = (i * Math.PI) / nslices;
      var comp1 = Math.sin(angle);
      var comp2 = Math.cos(angle);
  
      for (var j = 0; j <= nstacks; j++) {
        var phi = (j * 2 * Math.PI) / nstacks;
        var comp3 = Math.sin(phi);
        var comp4 = Math.cos(phi);
  
        var xcood = comp4 * comp1;
        var ycoord = comp2;
        var zcoord = comp3 * comp1;
        var utex = 1 - j / nstacks;
        var vtex = 1 - i / nslices;
  
        spVerts.push(radius * xcood, radius * ycoord, radius * zcoord);
        spNormals.push(xcood, ycoord, zcoord);
        spTexCoords.push(utex, vtex);
      }
    }
  
    // now compute the indices here
    for (var i = 0; i < nslices; i++) {
      for (var j = 0; j < nstacks; j++) {
        var id1 = i * (nstacks + 1) + j;
        var id2 = id1 + nstacks + 1;
  
        spIndicies.push(id1, id2, id1 + 1);
        spIndicies.push(id2, id2 + 1, id1 + 1);
      }
    }
}
  
function initSphereBuffer() {
    var nslices = 50;
    var nstacks = 50;
    var radius = 1.0;
  
    initSphere(nslices, nstacks, radius);
  
    // buffer for vertices
    spBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, spBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(spVerts), gl.STATIC_DRAW);
    spBuf.itemSize = 3;
    spBuf.numItems = spVerts.length / 3;
  
    // buffer for indices
    spIndexBuf = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, spIndexBuf);
    gl.bufferData(
      gl.ELEMENT_ARRAY_BUFFER,
      new Uint32Array(spIndicies),
      gl.STATIC_DRAW
    );
    spIndexBuf.itemsize = 1;
    spIndexBuf.numItems = spIndicies.length;
  
    // buffer for normals
    spNormalBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, spNormalBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(spNormals), gl.STATIC_DRAW);
    spNormalBuf.itemSize = 3;
    spNormalBuf.numItems = spNormals.length / 3;
  
    // buffer for texture coordinates
    spTexBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, spTexBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(spTexCoords), gl.STATIC_DRAW);
    spTexBuf.itemSize = 2;
    spTexBuf.numItems = spTexCoords.length / 2;
}

function drawSphere(mMatrix,color) {
    // Bind the vertex position buffer
  gl.bindBuffer(gl.ARRAY_BUFFER, spBuf);
  gl.vertexAttribPointer(aPositionLocation, spBuf.itemSize, gl.FLOAT, false, 0, 0);

  // Bind the normal buffer
  gl.bindBuffer(gl.ARRAY_BUFFER, spNormalBuf);
  gl.vertexAttribPointer(aNormalLocation, spNormalBuf.itemSize, gl.FLOAT, false, 0, 0);

  gl.bindBuffer(gl.ARRAY_BUFFER, spTexBuf);
  gl.vertexAttribPointer(aTexCoordLocation, spTexBuf.itemSize, gl.FLOAT, false, 0, 0);

  // Bind the index buffer
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, spIndexBuf);

  gl.uniform4fv(uColorLocation, color);
  gl.uniform3fv(uEyePos,eyePos);
  gl.uniformMatrix4fv(uMMatrixLocation, false, mMatrix);
  gl.uniformMatrix4fv(uVMatrixLocation, false, vMatrix);
  gl.uniformMatrix4fv(uPMatrixLocation, false, pMatrix);
  gl.uniformMatrix4fv(uNMatrixLocation, false, nMatrix);
  gl.uniformMatrix4fv(uWNMatrixLocation, false, wnMatrix);
  gl.uniform3fv(uLightLocation, lightLocation);
  gl.uniform1i(uflag,flag);
  // for texture binding
  gl.activeTexture(gl.TEXTURE0); // set texture unit 0 to use
  gl.bindTexture(gl.TEXTURE_CUBE_MAP, sampleTexture_env); // bind the texture object to the texture unit
  gl.uniform1i(ucubeMap, 0); // pass the texture unit to the shader

  gl.activeTexture(gl.TEXTURE2); // set texture unit 0 to use
  gl.bindTexture(gl.TEXTURE_2D, sampleTexture_table); // bind the texture object to the texture unit
  gl.uniform1i(uTextureLocation, 2); // pass the texture unit to the shader

  // Draw the sphere
  gl.drawElements(gl.TRIANGLES, spIndexBuf.numItems, gl.UNSIGNED_INT, 0);
}

function initTextures(textureFile) {
    var tex = gl.createTexture();
    tex.image = new Image();
    tex.image.src = textureFile;
    tex.image.onload = function () {
      handleTextureLoaded(tex);
    };
    return tex;
}
  
function handleTextureLoaded(texture) {
    gl.bindTexture(gl.TEXTURE_2D, texture);
    // gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1); // use it to flip Y if needed
    gl.texImage2D(
      gl.TEXTURE_2D, // 2D texture
      0, // mipmap level
      gl.RGB, // internal format
      gl.RGB, // format
      gl.UNSIGNED_BYTE, // type of data
      texture.image // array or <img>
    );
  
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(
      gl.TEXTURE_2D,
      gl.TEXTURE_MIN_FILTER,
      gl.LINEAR_MIPMAP_LINEAR
    );
  
    // drawScene();
}

function initCubeMap() {
  const faceInfos=[
    {
      target: gl.TEXTURE_CUBE_MAP_POSITIVE_X,
      url: posx_file,
    },
    {
      target: gl.TEXTURE_CUBE_MAP_NEGATIVE_X,
      url: negx_file,
    },
    {
      target: gl.TEXTURE_CUBE_MAP_POSITIVE_Y,
      url: posy_file,
    },
    {
      target: gl.TEXTURE_CUBE_MAP_NEGATIVE_Y,
      url: negy_file,
    },
    {
      target: gl.TEXTURE_CUBE_MAP_POSITIVE_Z,
      url: posz_file,
    },
    {
      target: gl.TEXTURE_CUBE_MAP_NEGATIVE_Z,
      url: negz_file,
    },
  ];

  cubemapTexture=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_CUBE_MAP, cubemapTexture);

  faceInfos.forEach((faceInfo) => {
    const {target, url} =faceInfo;
    gl.texImage2D(
      target,
      0,
      gl.RGBA,
      512,
      512,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      null
    );

    const image=new Image();
    image.src=url;
    image.addEventListener("load",function () {
      gl.bindTexture(gl.TEXTURE_CUBE_MAP, cubemapTexture);
      // gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1); // use it to flip Y if needed
      gl.texImage2D(target,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
      gl.generateMipmap(gl.TEXTURE_CUBE_MAP);
      // drawScene();
    });
  });

  gl.generateMipmap(gl.TEXTURE_CUBE_MAP);
  gl.texParameteri(
    gl.TEXTURE_CUBE_MAP,
    gl.TEXTURE_MIN_FILTER,
    gl.LINEAR_MIPMAP_LINEAR
  );
  return cubemapTexture;
}

function initObject() {
  // XMLHttpRequest objects are used to interact with servers
  // It can be used to retrieve any type of data, not just XML.
  var request = new XMLHttpRequest();
  request.open("GET", input_JSON);
  // MIME: Multipurpose Internet Mail Extensions
  // It lets users exchange different kinds of data files
  request.overrideMimeType("application/json");
  request.onreadystatechange = function () {
    //request.readyState == 4 means operation is done
    if (request.readyState == 4) {
      processObject(JSON.parse(request.responseText));
    }
  };
  request.send();
}

function processObject(objData) {
  objVertexPositionBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, objVertexPositionBuffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array(objData.vertexPositions),
    gl.STATIC_DRAW
  );
  objVertexPositionBuffer.itemSize = 3;
  objVertexPositionBuffer.numItems = objData.vertexPositions.length / 3;

  objVertexIndexBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, objVertexIndexBuffer);
  gl.bufferData(
    gl.ELEMENT_ARRAY_BUFFER,
    new Uint32Array(objData.indices),
    gl.STATIC_DRAW
  );
  objVertexIndexBuffer.itemSize = 1;
  objVertexIndexBuffer.numItems = objData.indices.length;

  objVertexNormalBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, objVertexNormalBuffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array(objData.vertexNormals),
    gl.STATIC_DRAW
  );
  objVertexNormalBuffer.itemSize = 3;
  objVertexNormalBuffer.numItems = objData.vertexNormals.length / 3;

  objVertexTextureBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, objVertexTextureBuffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array(objData.vertexTextureCoords),
    gl.STATIC_DRAW
  );
  objVertexTextureBuffer.itemSize = 2;
  objVertexTextureBuffer.numItems = objData.vertexTextureCoords.length / 2;

  drawScene();
}

function drawObject(color) {
  gl.bindBuffer(gl.ARRAY_BUFFER, objVertexPositionBuffer);
  gl.vertexAttribPointer(
    aPositionLocation,
    objVertexPositionBuffer.itemSize,
    gl.FLOAT,
    false,
    0,
    0
  );

  gl.bindBuffer(gl.ARRAY_BUFFER, objVertexNormalBuffer);
  gl.vertexAttribPointer(aNormalLocation, objVertexNormalBuffer.itemSize, gl.FLOAT, false, 0, 0);

  gl.bindBuffer(gl.ARRAY_BUFFER, objVertexTextureBuffer);
  gl.vertexAttribPointer(aTexCoordLocation, objVertexTextureBuffer.itemSize, gl.FLOAT, false, 0, 0);

  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, objVertexIndexBuffer);

  gl.uniform4fv(uDiffuseTermLocation, color);
  gl.uniform4fv(uColorLocation, color);
  gl.uniform3fv(uEyePos,eyePos);
  gl.uniformMatrix4fv(uMMatrixLocation, false, mMatrix);
  gl.uniformMatrix4fv(uVMatrixLocation, false, vMatrix);
  gl.uniformMatrix4fv(uPMatrixLocation, false, pMatrix);
  gl.uniformMatrix4fv(uNMatrixLocation, false, nMatrix);
  gl.uniformMatrix4fv(uWNMatrixLocation, false, wnMatrix);
  gl.uniform3fv(uLightLocation, lightLocation);
  gl.uniform1i(uflag,flag);

  gl.activeTexture(gl.TEXTURE0); // set texture unit 0 to use
  gl.bindTexture(gl.TEXTURE_CUBE_MAP, sampleTexture_env); // bind the texture object to the texture unit
  gl.uniform1i(ucubeMap, 0); // pass the texture unit to the shader

  gl.activeTexture(gl.TEXTURE2); // set texture unit 0 to use
  gl.bindTexture(gl.TEXTURE_2D, sampleTexture_table); // bind the texture object to the texture unit
  gl.uniform1i(uTextureLocation, 2); // pass the texture unit to the shader


  gl.drawElements(
    gl.TRIANGLES,
    objVertexIndexBuffer.numItems,
    gl.UNSIGNED_INT,
    0
  );
}

function drawScene() {
  if (animation) {
    window.cancelAnimationFrame(animation);
  }
  var animate = function() {
    if(anim=="on") {
      degree0=(degree0+0.25)%360;
      eyePos[0]=2*Math.sin(degToRad(-degree0));
      eyePos[2]=2*Math.cos(degToRad(-degree0));
    }
    gl.viewport(0, 0, gl.viewportWidth, gl.viewportHeight);
    gl.clearColor(0.9, 0.9, 0.9, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    // set up the view matrix, multiply into the modelview matrix
    mat4.identity(vMatrix);
    vMatrix = mat4.lookAt(eyePos, COI, viewUp, vMatrix);
    //set up perspective projection matrix
    mat4.identity(pMatrix);
    mat4.perspective(60, 1.0, 0.01, 1000, pMatrix);
    //set up the model matrix
    mat4.identity(mMatrix);
    // transformations applied here on model matrix
    // mMatrix = mat4.rotate(mMatrix, degToRad(degree0), [0, 1, 0]);
    mMatrix = mat4.rotate(mMatrix, degToRad(degree1), [1, 0, 0]);
    nMatrix=mat4.transpose(mat4.inverse(mat4.multiply(mMatrix,vMatrix,nMatrix)));
    wnMatrix = mat4.transpose(mat4.inverse(mMatrix));
    // Now draw the cube
    var color = [0.2, 0.4, 0.2, 1]; // specify color for the cube

    //-----------------------teapot-----------------
    pushMatrix(matrixStack, mMatrix);
    flag=0;
    mMatrix = mat4.translate(mMatrix,[0.0,0.4,-0.1]);
    mMatrix = mat4.scale(mMatrix, [0.05, 0.05, 0.05]);
    nMatrix=mat4.transpose(mat4.inverse(mat4.multiply(mMatrix,vMatrix,nMatrix)));
    drawObject(color);
    mMatrix=popMatrix(matrixStack);
    //------------------------rubik's cube-----------
    pushMatrix(matrixStack, mMatrix);
    flag=2;
    mMatrix = mat4.translate(mMatrix,[0.4,0.15,0.8]);
    mMatrix = mat4.rotate(mMatrix, degToRad(-4), [1, 0, 0]);
    mMatrix = mat4.rotate(mMatrix, degToRad(-10), [0, 1, 0]);
    mMatrix = mat4.rotate(mMatrix, degToRad(2), [0, 0, 1]);
    mMatrix = mat4.translate(mMatrix,[0.01,0.02,0]);
    mMatrix = mat4.scale(mMatrix, [0.2, 0.2, 0.2]);
    drawCube(mMatrix,color,sampleTexture_cube);
    mMatrix=popMatrix(matrixStack);
    //------------------------first sphere green-----------
    pushMatrix(matrixStack, mMatrix);
    flag=4;
    mMatrix = mat4.translate(mMatrix,[0.0,0.2,1]);
    mMatrix = mat4.translate(mMatrix,[0.01,0.02,0]);
    mMatrix = mat4.scale(mMatrix, [0.14, 0.14, 0.14]);
    color=[0.064,0.193,0.02,1];
    drawSphere(mMatrix,color);
    mMatrix=popMatrix(matrixStack);
    //------------------------second sphere purple-----------
    pushMatrix(matrixStack, mMatrix);
    mMatrix = mat4.translate(mMatrix,[0.6,0.12,0.3]);
    mMatrix = mat4.translate(mMatrix,[0.01,0.02,0]);
    mMatrix = mat4.scale(mMatrix, [0.12, 0.12, 0.12]);
    color=[0.16,0.078,0.315,1];
    drawSphere(mMatrix,color);
    mMatrix=popMatrix(matrixStack);
    //-----------------------table------------------
    pushMatrix(matrixStack, mMatrix);
    flag=3;
    mMatrix = mat4.translate(mMatrix,[0.0,-0.01,0.0]);
    mMatrix = mat4.rotate(mMatrix, degToRad(-5), [1, 0, 0]);
    mMatrix = mat4.scale(mMatrix, [1.4, 0.01, 1.2]);
    drawSphere(mMatrix,color);
    mMatrix=popMatrix(matrixStack);
    //---------------table-legs-------------------
    pushMatrix(matrixStack, mMatrix);
    mMatrix = mat4.translate(mMatrix,[0.8,-0.62,0.6]);
    mMatrix = mat4.scale(mMatrix, [0.18, 1.3, 0.2]);
    drawCube(mMatrix,color,sampleTexture_table);
    mMatrix=popMatrix(matrixStack);

    pushMatrix(matrixStack, mMatrix);
    mMatrix = mat4.translate(mMatrix,[-0.8,-0.62,0.6]);
    mMatrix = mat4.scale(mMatrix, [0.18, 1.3, 0.2]);
    drawCube(mMatrix,color,sampleTexture_table);
    mMatrix=popMatrix(matrixStack);

    pushMatrix(matrixStack, mMatrix);
    mMatrix = mat4.translate(mMatrix,[0.8,-0.72,-0.6]);
    mMatrix = mat4.scale(mMatrix, [0.18, 1.3, 0.2]);
    drawCube(mMatrix,color,sampleTexture_table);
    mMatrix=popMatrix(matrixStack);

    pushMatrix(matrixStack, mMatrix);
    mMatrix = mat4.translate(mMatrix,[-0.8,-0.72,-0.6]);
    mMatrix = mat4.scale(mMatrix, [0.18, 1.3, 0.2]);
    drawCube(mMatrix,color,sampleTexture_table);
    mMatrix=popMatrix(matrixStack);

    //-----------------------refracting cuboid------------------
    pushMatrix(matrixStack, mMatrix);
    flag=1;
    mMatrix = mat4.translate(mMatrix,[-0.6,0.26,0.6]);
    mMatrix = mat4.rotate(mMatrix, degToRad(30), [0, 1, 0]);
    mMatrix = mat4.rotate(mMatrix, degToRad(-3), [0, 0, 1]);
    mMatrix = mat4.rotate(mMatrix, degToRad(-6), [1, 0, 0]);
    mMatrix = mat4.scale(mMatrix, [0.2, 0.4, 0.2]);
    drawCube(mMatrix,color,sampleTexture_cube);
    mMatrix=popMatrix(matrixStack);
    
    //-------------------skybox-----------------------------
    pushMatrix(matrixStack, mMatrix);
    flag=2;
    mMatrix = mat4.translate(mMatrix,[0,0,-99.5]);
    mMatrix = mat4.scale(mMatrix, [200, 200, 200]);
    drawSquare(mMatrix,color,negz);
    mMatrix=popMatrix(matrixStack);

    pushMatrix(matrixStack, mMatrix);
    mMatrix = mat4.translate(mMatrix,[0,0,99.5]);
    mMatrix = mat4.scale(mMatrix, [200, 200, 200]);
    drawSquare(mMatrix,color,posz);
    mMatrix=popMatrix(matrixStack);

    pushMatrix(matrixStack, mMatrix);
    mMatrix = mat4.translate(mMatrix,[0,-99.5,0]);
    mMatrix = mat4.rotate(mMatrix, degToRad(90), [1, 0, 0]);
    mMatrix = mat4.rotate(mMatrix, degToRad(180), [0, 1, 0]);
    mMatrix = mat4.scale(mMatrix, [200, 200, 200]);
    drawSquare(mMatrix,color,negy);
    mMatrix=popMatrix(matrixStack);

    pushMatrix(matrixStack, mMatrix);
    mMatrix = mat4.translate(mMatrix,[0,99.5,0]);
    mMatrix = mat4.rotate(mMatrix, degToRad(90), [1, 0, 0]);
    mMatrix = mat4.rotate(mMatrix, degToRad(180), [0, 1, 0]);
    mMatrix = mat4.scale(mMatrix, [200, 200, 200]);
    drawSquare(mMatrix,color,posy);
    mMatrix=popMatrix(matrixStack);

    pushMatrix(matrixStack, mMatrix);
    mMatrix = mat4.translate(mMatrix,[-99.5,0,0]);
    mMatrix = mat4.rotate(mMatrix, degToRad(90), [0, 1, 0]);
    // mMatrix = mat4.rotate(mMatrix, degToRad(180), [0, 1, 0]);
    mMatrix = mat4.scale(mMatrix, [200, 200, 200]);
    drawSquare(mMatrix,color,negx);
    mMatrix=popMatrix(matrixStack);

    pushMatrix(matrixStack, mMatrix);
    mMatrix = mat4.translate(mMatrix,[99.5,0,0]);
    mMatrix = mat4.rotate(mMatrix, degToRad(90), [0, 1, 0]);
    mMatrix = mat4.rotate(mMatrix, degToRad(180), [0, 1, 0]);
    mMatrix = mat4.scale(mMatrix, [200, 200, 200]);
    drawSquare(mMatrix,color,posx);
    mMatrix=popMatrix(matrixStack);
    animation = window.requestAnimationFrame(animate);
  }
  animate();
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
    if (
      event.layerX <= canvas.width &&
      event.layerX >= 0 &&
      event.layerY <= canvas.height &&
      event.layerY >= 0
    ) {
      var mouseX = event.clientX;
      var diffX1 = mouseX - prevMouseX;
      prevMouseX = mouseX;
      degree0 = degree0 + diffX1 / 5;
      eyePos[0]=2*Math.sin(-(degToRad(degree0)));
      eyePos[2]=2*Math.cos(degToRad(degree0));
      var mouseY = canvas.height - event.clientY;
      var diffY2 = mouseY - prevMouseY;
      prevMouseY = mouseY;
      degree1 = degree1 - diffY2 / 5;
      // eyePos[1]=Math.sqrt(5)*Math.sin((degToRad(degree1+26.565)));
      // eyePos[2]=2*Math.cos(degToRad(degree1+26.565));
      // console.log(degree1);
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

function webGLStart() {
    canvas = document.getElementById("3DTextureMapExample");
    document.addEventListener("mousedown", onMouseDown, false);
  
    // initialize WebGL
    initGL(canvas);
    // initialize shader program
    shaderProgram = initShaders();
    
    gl.enable(gl.DEPTH_TEST);
  
    //get locations of attributes and uniforms declared in the shader
    aPositionLocation = gl.getAttribLocation(shaderProgram, "aPosition");
    aNormalLocation = gl.getAttribLocation(shaderProgram, "aNormal");
    aTexCoordLocation = gl.getAttribLocation(shaderProgram, "aTexCoords");
    uMMatrixLocation = gl.getUniformLocation(shaderProgram, "uMMatrix");
    uVMatrixLocation = gl.getUniformLocation(shaderProgram, "uVMatrix");
    uPMatrixLocation = gl.getUniformLocation(shaderProgram, "uPMatrix");
    uNMatrixLocation = gl.getUniformLocation(shaderProgram, "uNMatrix");
    uWNMatrixLocation = gl.getUniformLocation(shaderProgram, "uWNMatrix");
    uColorLocation = gl.getUniformLocation(shaderProgram, "objColor");
    uEyePos = gl.getUniformLocation(shaderProgram, "eyePos");
    uLightLocation = gl.getUniformLocation(shaderProgram, "lightLocation");
    uTextureLocation = gl.getUniformLocation(shaderProgram, "uTexture");
    ucubeMap = gl.getUniformLocation(shaderProgram, "cubeMap");
    uDiffuseTermLocation = gl.getUniformLocation(shaderProgram, "diffuseTerm");
    uflag=gl.getUniformLocation(shaderProgram, "flag");
    //enable the attribute arrays
    gl.enableVertexAttribArray(aPositionLocation);
    gl.enableVertexAttribArray(aNormalLocation);
    gl.enableVertexAttribArray(aTexCoordLocation);
  
    //initialize buffers for the square
    initSquareBuffer();
    initCubeBuffer();
    initSphereBuffer();
    sampleTexture_env=initCubeMap();
    posx = initTextures(posx_file);
    posy = initTextures(posy_file);
    posz = initTextures(posz_file);
    negz = initTextures(negz_file);
    negx = initTextures(negx_file);
    negy = initTextures(negy_file);
    sampleTexture_cube = initTextures(textureFile_cube);
    sampleTexture_table = initTextures(textureFile_table);
    initObject();
    // drawScene();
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
