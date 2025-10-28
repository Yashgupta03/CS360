////////////////////////////////////////////////////////////////////////
//  A simple WebGL program to draw a 3D cube wirh basic interaction.
//

var gl;
var canvas;

var buf;
var indexBuf;
var aPositionLocation;

var degree1 = 0.0;
var degree0 = 0.0;
var prevMouseX = 0.0;
var prevMouseY = 0.0;

// specify camera/eye coordinate system parameters
var eyePos = [0.0, 0.0, 2.0];
var COI = [0.0, 0.0, 0.0];
var viewUp = [0.0, 1.0, 0.0];
var camPos=[0.0,0.0,1.4];
var ucamPos;
var uLightLocation;
var lightPos=[0.0,3.0,2.2];
var bounce=1;
var ubounce;
var mode=4;
var umode;
var shad=0;
var ushad;
var r_shad=0;
var ur_shad;
// Vertex shader code
const vertexShaderCode = `#version 300 es
in vec3 aPosition;
void main() {
  gl_Position = vec4(aPosition,1.0);
}`;

// Fragment shader code
const fragShaderCode = `#version 300 es
precision mediump float;
out vec4 fragColor;
uniform vec3 camPos;
uniform vec3 lightLocation;
uniform int bounce;
uniform int mode;
uniform int shad;
uniform int r_shad;
struct Sphere {
    vec3 center;
    float radius;
    vec3 color;
};
struct Ray {
    vec3 origin;
    vec3 direction;
};
vec3 intersect(Ray r, Sphere s) {
    float a=dot(r.direction,r.direction);
    float b=2.0*dot(r.direction,(r.origin-s.center));
    float c=dot(r.origin-s.center,r.origin-s.center)-s.radius*s.radius;
    
    if(b*b-4.0*a*c>=0.0) {
        float t1=(-b+sqrt(b*b-4.0*a*c))/(2.0*a);
        float t2=(-b-sqrt(b*b-4.0*a*c))/(2.0*a);
        
        //------------------------point of contact of ray from camera--------------
        if(t2<0.0){
            return vec3(1000.0,1000.0,1000.0);
        }
        vec3 p2=r.origin+t2*r.direction;
        return p2;
    }
    return vec3(1000.0,1000.0,1000.0);
}

vec3 rotateAround(vec3 v, float theta, int k)
{   theta=radians(theta);
    if(k==0) return vec3(v.x,v.y*cos(theta)+v.z*sin(theta),-v.y*sin(theta)+v.z*cos(theta));
    else if(k==1) return vec3(v.x*cos(theta)-v.z*sin(theta),v.y,v.x*sin(theta)+v.z*cos(theta));
    else if(k==2) return vec3(v.x*cos(theta)+v.y*sin(theta),-v.x*sin(theta)+v.y*cos(theta),v.z);
    else if(k==3) return vec3(v.x,v.y*cos(-theta)+v.z*sin(-theta),-v.y*sin(-theta)+v.z*cos(-theta));
    else if(k==4) return vec3(v.x*cos(-theta)-v.z*sin(-theta),v.y,v.x*sin(-theta)+v.z*cos(-theta));
    else if(k==5) return vec3(v.x*cos(-theta)+v.y*sin(-theta),-v.x*sin(-theta)+v.y*cos(-theta),v.z);
    return v;
}

void main() {
    fragColor = vec4(0.0,0.0,0.0,1.0);
    int i,j;
    Sphere s1[4];
    //---------------------red-----------
    s1[1].center=vec3(0.0,0.26,-0.6);
    s1[1].radius=0.7;
    s1[1].color=vec3(0.68,0.12,0.12);

    //-------------------green-------------
    s1[3].center=vec3(-0.62,0.1,0.4);
    s1[3].radius=0.34;
    s1[3].color=vec3(0.004,0.6,0.00);
    
    //----------------------blue-----------
    s1[2].center=vec3(0.62,0.1,0.4);
    s1[2].radius=0.34;
    s1[2].color=vec3(0.02,0.02,0.92);
    
    //------------------grey-------------
    s1[0].center=vec3(0.0,-6.6,0.0);
    s1[0].radius=6.0;
    s1[0].color=vec3(0.34,0.34,0.34);
    
    Ray prim_ray;
    prim_ray.origin=camPos;
    vec2 screenPos = gl_FragCoord.xy/vec2(680.0, 684.0);
    prim_ray.direction = normalize(vec3(screenPos * 2.0 - 1.0, -1.0));
    Ray light;
    light.origin=lightLocation;
    for(i=0;i<4;i++) {
        vec3 p2=intersect(prim_ray,s1[i]);
        if(p2==vec3(1000.0,1000.0,1000.0)) {
            continue;
        }
        //-------------------------normal--------------------------
        vec3 normal=normalize(p2-s1[i].center);
        //---------------------------light source and its direction from fragment------------
        light.direction=normalize(light.origin-p2);
        //-----------------------------Reflected ray---------------------
        vec3 R=normalize(-reflect(light.direction,normal));
        //------------------------------view vector-----------------
        vec3 V=normalize(camPos-p2);
        
        float cos_theta=max(dot(normal,light.direction),0.0);
        float cos_phi=max(dot(V,R),0.0);
        
        vec3 ldiff=cos_theta*s1[i].color;
        vec3 lspec=(pow(cos_phi,44.0))*vec3(1.0,1.0,1.0);
        if(i==1) lspec=0.7*(pow(cos_phi,10.0))*vec3(1.0,1.0,1.0);
        else if(i==3) lspec=0.8*(pow(cos_phi,24.0))*vec3(1.0,1.0,1.0);
        vec3 lamb=0.2*(s1[i].color);
        
        fragColor=vec4(ldiff+lspec+lamb,1.0);
        
        //---------------------------shadow-------------------------
        if(mode==2||mode==4) {
            float bias=0.08;
            Ray sec_light[8];
            sec_light[0].origin=vec3(lightLocation.x+bias,lightLocation.yz);
            sec_light[1].origin=vec3(lightLocation.x-bias,lightLocation.yz);
            sec_light[2].origin=vec3(lightLocation.x,lightLocation.y+bias,lightLocation.z);
            sec_light[3].origin=vec3(lightLocation.x,lightLocation.y-bias,lightLocation.z);
            sec_light[4].origin=vec3(lightLocation.x-bias,lightLocation.y-bias,lightLocation.z);
            sec_light[5].origin=vec3(lightLocation.x-bias,lightLocation.y+bias,lightLocation.z);
            sec_light[6].origin=vec3(lightLocation.x+bias,lightLocation.y-bias,lightLocation.z);
            sec_light[7].origin=vec3(lightLocation.x+bias,lightLocation.y+bias,lightLocation.z);
            float count=0.0;
            Ray sec_ray;
            sec_ray.direction=normalize(light.origin-p2);
            sec_ray.origin=p2;
            for(j=0;j<4;j++) {
                count=0.0;
                if(j==i) continue;
                vec3 sp=intersect(sec_ray,s1[j]);
                if(shad==0) {
                    if(sp!=vec3(1000.0,1000.0,1000.0)) {
                        fragColor=mix(fragColor,vec4(0.0,0.0,0.0,1.0),0.7);
                    }
                }
                if(shad==1) {
                    for(int k=0;k<8;k++){
                        sec_ray.direction=normalize(sec_light[k].origin-p2);
                        sp=intersect(sec_ray,s1[j]);
                        if(sp!=vec3(1000.0,1000.0,1000.0)) {
                            count=count+1.0;
                        }
                    }
                    fragColor=mix(fragColor,vec4(0.0,0.0,0.0,1.0),count*0.0875);
                }
            }
        }
        
        //--------------------------------reflection---------------------
        if(mode==3||mode==4) {
            Ray sec_ray_ref;
            vec3 rp;
            sec_ray_ref.direction=-V;
            rp=p2;
            vec3 normal_sp=normal;
            int bo=0;
            int sp_no=i;
            int flag=0; //intersected with ball=1 or not=0
            for(bo=0;bo<bounce;bo++) {
                flag=0;
                sec_ray_ref.direction=normalize(reflect(sec_ray_ref.direction,normal_sp));
                sec_ray_ref.origin=rp;
                for(j=0;j<4;j++) {
                    if(j==sp_no) continue;
                    rp=intersect(sec_ray_ref,s1[j]);
                    if(rp!=vec3(1000.0,1000.0,1000.0) && r_shad==1) {
                        vec3 normal,R,V,ldiff,lspec,lamb,col,rp_ref;
                        float cos_theta,cos_phi;
                        int count_ref=0;
                        col=vec3(0.0,0.0,0.0);
                        Ray sec_ray_ref_alt;
                        sec_ray_ref_alt.origin=sec_ray_ref.origin;
                        sec_ray_ref_alt.direction=sec_ray_ref.direction;
                        for(int k=0;k<7;k++) {
                            sec_ray_ref_alt.direction=normalize(rotateAround(sec_ray_ref.direction,1.0,k));
                            rp_ref=intersect(sec_ray_ref_alt,s1[j]);
                            if(rp_ref!=vec3(1000.0,1000.0,1000.0)) {
                                normal=normalize(rp_ref-s1[j].center);
                                light.direction=normalize(light.origin-rp_ref);
                                R=normalize(-reflect(light.direction,normal));
                                V=normalize(camPos-rp_ref);
                        
                                cos_theta=max(dot(normal,light.direction),0.0);
                                cos_phi=max(dot(V,R),0.0);
                                
                                ldiff=cos_theta*s1[j].color;
                                lspec=(pow(cos_phi,44.0))*vec3(1.0,1.0,1.0);
                                if(i==1) lspec=0.7*(pow(cos_phi,10.0))*vec3(1.0,1.0,1.0);
                                else if(i==3) lspec=0.8*(pow(cos_phi,24.0))*vec3(1.0,1.0,1.0);
                                lamb=0.2*(s1[j].color);

                                col+=vec3(ldiff+lspec+lamb);
                                count_ref++;
                            }
                        }
                        col=col/float(count_ref);
                        fragColor=mix(fragColor,vec4(col,1.0),(0.4/7.0)*float(count_ref));
   
                        normal_sp=normalize(rp-s1[j].center);
                        sp_no=j;
                        flag=1;
                        break;
                    }
                    else if(rp!=vec3(1000.0,1000.0,1000.0) && r_shad==0) {
                      vec3 normal=normalize(rp-s1[j].center);
                      light.direction=normalize(light.origin-rp);
                      vec3 R=normalize(-reflect(light.direction,normal));
                      vec3 V=normalize(camPos-rp);
                      
                      float cos_theta=max(dot(normal,light.direction),0.0);
                      float cos_phi=max(dot(V,R),0.0);
                      
                      vec3 ldiff=cos_theta*s1[j].color;
                      vec3 lspec=(pow(cos_phi,44.0))*vec3(1.0,1.0,1.0);
                      if(i==1) lspec=0.7*(pow(cos_phi,10.0))*vec3(1.0,1.0,1.0);
                      else if(i==3) lspec=0.8*(pow(cos_phi,24.0))*vec3(1.0,1.0,1.0);
                      vec3 lamb=0.2*(s1[j].color);
                      
                      fragColor=mix(fragColor,vec4(ldiff+lspec+lamb,1.0),0.4);
                      // fragColor=vec4(ldiff+lspec+lamb,1.0);
  
                      normal_sp=normalize(rp-s1[j].center);
                      sp_no=j;
                      flag=1;
                      break;
                  }
                }
                if(flag!=1) {
                    break;
                }
            }
        } 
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

function degToRad(degrees) {
  return (degrees * Math.PI) / 180;
}

function initSquareBuffer() {
    // buffer for point locations
    const sqVertices = new Float32Array([
      1.0, 1.0, -1.0, 1.0, -1.0, -1.0, 1.0, -1.0,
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
  
function drawSquare() {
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
gl.uniform3fv(ucamPos, camPos);
gl.uniform3fv(uLightLocation, lightPos);
gl.uniform1i(ubounce, bounce);
gl.uniform1i(umode, mode);
gl.uniform1i(ushad, shad);
gl.uniform1i(ur_shad, r_shad);
// now draw the square
gl.drawElements(
    gl.TRIANGLES,
    sqVertexIndexBuffer.numItems,
    gl.UNSIGNED_SHORT,
    0
);
}
  
//////////////////////////////////////////////////////////////////////
//Main drawing routine
function drawScene() {
  gl.viewport(0, 0, gl.viewportWidth, gl.viewportHeight);
  gl.clearColor(0.9, 0.9, 0.95, 1.0);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

  drawSquare();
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

    var mouseY = canvas.height - event.clientY;
    var diffY2 = mouseY - prevMouseY;
    prevMouseY = mouseY;
    degree1 = degree1 - diffY2 / 5;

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
  canvas = document.getElementById("canvas");
  document.addEventListener("mousedown", onMouseDown, false);

  // initialize WebGL
  initGL(canvas);

  // initialize shader program
  shaderProgram = initShaders();

  //get locations of attributes and uniforms declared in the shader
  aPositionLocation = gl.getAttribLocation(shaderProgram, "aPosition");
  ucamPos = gl.getUniformLocation(shaderProgram, "camPos");
  uLightLocation = gl.getUniformLocation(shaderProgram, "lightLocation");  
  ubounce = gl.getUniformLocation(shaderProgram, "bounce");
  umode = gl.getUniformLocation(shaderProgram, "mode");
  ushad = gl.getUniformLocation(shaderProgram, "shad");
  ur_shad = gl.getUniformLocation(shaderProgram, "r_shad");
  gl.enable(gl.DEPTH_TEST);

  //enable the attribute arrays
  gl.enableVertexAttribArray(aPositionLocation);

  //initialize buffers for the square
initSquareBuffer();
    var x_cord = document.getElementById("x_cord");
  var output1 = document.getElementById("demo1");
  output1.innerHTML = x_cord.value;
  x_cord.oninput = function() {
    output1.innerHTML = this.value;
    lightPos[0]=this.value;
    drawScene();
  }
  var y_cord = document.getElementById("y_cord");
  var output2 = document.getElementById("demo2");
  output2.innerHTML = y_cord.value;
  y_cord.oninput = function() {
    output2.innerHTML = this.value;
    lightPos[1]=this.value;
    drawScene();
  }
  var z_cord = document.getElementById("z_cord");
  var output3 = document.getElementById("demo3");
  output3.innerHTML = z_cord.value;
  z_cord.oninput = function() {
    output3.innerHTML = this.value;
    lightPos[2]=this.value;
    drawScene();
  }
  var b_lvl = document.getElementById("b_lvl");
  var output4 = document.getElementById("demo4");
  output4.innerHTML = b_lvl.value;
  b_lvl.oninput = function() {
    output4.innerHTML = this.value;
    bounce=this.value;
    drawScene();
  }
  drawScene();
}

function fun(elem) {
    mode=parseInt(elem.id);
    drawScene();
}

function fun1(elem) {
    if(elem.id=="hard") shad=0;
    else shad=1;
    drawScene();
}
function fun2(elem) {
  if(elem.id=="rhard") r_shad=0;
  else r_shad=1;
  drawScene();
}