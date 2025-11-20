import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

// --- 全局配置 ---
const COLORS = {
    neon: 0x00ffcc,
    secondary: 0x0066ff,
    dark: 0x050505,
    metal: 0x111111
};

// --- 1. 场景初始化 ---
const scene = new THREE.Scene();
scene.background = new THREE.Color(COLORS.dark);
scene.fog = new THREE.FogExp2(COLORS.dark, 0.03);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, 2, 18);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);
// 启用阴影
renderer.shadowMap.enabled = true; 
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.2;
document.getElementById('canvas-container').appendChild(renderer.domElement);

// --- 2. 音频系统 (Web Audio API) ---
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
// 简单的五声音阶频率
const notes = [523.25, 587.33, 659.25, 783.99, 880.00, 1046.50]; // C5, D5, E5, G5, A5, C6

function playTone(index) {
    if (audioCtx.state === 'suspended') audioCtx.resume();

    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    osc.type = 'sine'; // 笛子音色接近正弦波
    osc.frequency.setValueAtTime(notes[index % notes.length], audioCtx.currentTime);
    
    // 包络 (ADSR) - 让声音听起来像吹奏
    gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
    gainNode.gain.linearRampToValueAtTime(0.3, audioCtx.currentTime + 0.05); // Attack
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.8); // Decay

    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    osc.start();
    osc.stop(audioCtx.currentTime + 1);

    // 触发视觉特效
    triggerVisuals(index);
}

// --- 3. 3D 模型构建 (高精度) ---
const fluteGroup = new THREE.Group();

// 3.1 笛身 (PBR材质)
const bodyGeo = new THREE.CylinderGeometry(0.8, 0.8, 22, 64);
const bodyMat = new THREE.MeshPhysicalMaterial({ 
    color: COLORS.metal,
    metalness: 0.9,
    roughness: 0.2,
    clearcoat: 1.0,
    clearcoatRoughness: 0.1,
    emissive: COLORS.neon,
    emissiveIntensity: 0.1 // 微弱自发光
});
const fluteBody = new THREE.Mesh(bodyGeo, bodyMat);
fluteBody.rotation.z = Math.PI / 2;
fluteBody.castShadow = true;
fluteGroup.add(fluteBody);

// 3.2 交互热点 (隐形的可点击区域，对应真实的音孔)
const holes = [];
const holeVisuals = []; // 用于发光的孔
const holePositions = [-6, -3.5, -1, 1.5, 4, 6.5]; 

holePositions.forEach((x, i) => {
    // 视觉孔 (发光环)
    const ringGeo = new THREE.TorusGeometry(0.82, 0.08, 16, 32);
    const ringMat = new THREE.MeshBasicMaterial({ color: COLORS.neon });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.y = Math.PI / 2;
    ring.position.x = x;
    fluteGroup.add(ring);
    holeVisuals.push(ring);

    // 物理孔 (黑色凹陷)
    const holeGeo = new THREE.CylinderGeometry(0.3, 0.3, 1.7, 32);
    const holeMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
    const hole = new THREE.Mesh(holeGeo, holeMat);
    hole.rotation.x = Math.PI / 2;
    hole.position.set(x, 0, 0);
    fluteGroup.add(hole);

    // 碰撞检测体 (隐形，比孔大，方便点击)
    const hitGeo = new THREE.BoxGeometry(2, 2, 2);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    const hitBox = new THREE.Mesh(hitGeo, hitMat);
    hitBox.position.set(x, 0, 0);
    hitBox.userData = { id: i }; // 存储音符索引
    fluteGroup.add(hitBox);
    holes.push(hitBox);
});

// 3.3 笛膜 (动态震动部分)
const dimuGeo = new THREE.PlaneGeometry(1.5, 1.5);
const dimuMat = new THREE.MeshBasicMaterial({ 
    color: COLORS.neon, 
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.8
});
const dimu = new THREE.Mesh(dimuGeo, dimuMat);
dimu.rotation.x = -Math.PI / 2;
dimu.position.set(-10, 0.85, 0);
fluteGroup.add(dimu);

// 3.4 笛头吹孔
const blowHoleGeo = new THREE.CylinderGeometry(0.4, 0.4, 1.7, 32);
const blowHoleMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
const blowHole = new THREE.Mesh(blowHoleGeo, blowHoleMat);
blowHole.rotation.x = Math.PI / 2;
blowHole.position.set(-14, 0, 0);
fluteGroup.add(blowHole);

scene.add(fluteGroup);

// --- 4. 背景网格与环境 ---
const gridHelper = new THREE.GridHelper(100, 50, COLORS.neon, 0x222222);
gridHelper.position.y = -5;
scene.add(gridHelper);

// 添加一些漂浮的几何体
const floatingParticles = new THREE.Group();
const particleGeo = new THREE.OctahedronGeometry(0.2);
const particleMat = new THREE.MeshBasicMaterial({ color: COLORS.secondary, wireframe: true });

for(let i=0; i<50; i++) {
    const mesh = new THREE.Mesh(particleGeo, particleMat);
    mesh.position.set(
        (Math.random() - 0.5) * 40,
        (Math.random() - 0.5) * 20,
        (Math.random() - 0.5) * 20 - 5
    );
    floatingParticles.add(mesh);
}
scene.add(floatingParticles);

// 灯光
const light1 = new THREE.PointLight(COLORS.neon, 2, 50);
light1.position.set(0, 5, 5);
scene.add(light1);
const light2 = new THREE.SpotLight(COLORS.secondary, 5);
light2.position.set(-10, 10, -5);
scene.add(light2);

// --- 5. 特效系统 (Bloom & 冲击波) ---
const renderScene = new RenderPass(scene, camera);
const bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 1.5, 0.4, 0.85);
bloomPass.threshold = 0.1;
bloomPass.strength = 2.5; // 极强辉光
bloomPass.radius = 0.5;

const composer = new EffectComposer(renderer);
composer.addPass(renderScene);
composer.addPass(bloomPass);

// 冲击波粒子数组
let shockwaves = [];

function createShockwave(x, y, z) {
    const geometry = new THREE.RingGeometry(0.5, 0.6, 32);
    const material = new THREE.MeshBasicMaterial({ 
        color: COLORS.neon, 
        side: THREE.DoubleSide,
        transparent: true, 
        opacity: 1 
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.rotation.x = Math.PI / 2; // 水平
    mesh.lookAt(camera.position); // 朝向摄像机
    scene.add(mesh);
    shockwaves.push({ mesh, scale: 1, opacity: 1 });
}

function triggerVisuals(index) {
    // 1. 笛子震动
    fluteGroup.scale.set(1.05, 1.05, 1.05);
    setTimeout(() => fluteGroup.scale.set(1,1,1), 100);

    // 2. 对应孔位发光增强
    const hole = holeVisuals[index % holeVisuals.length];
    hole.scale.set(1.5, 1.5, 1.5);
    
    // 3. 创建冲击波
    createShockwave(hole.position.x, 0, 0);

    // 4. UI 视觉反馈 (模拟均衡器)
    updateVisualizerUI();
}

// --- 6. 交互逻辑 ---
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();

window.addEventListener('click', (event) => {
    // UI层点击不触发
    if(event.target.closest('.controls')) return;

    mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

    raycaster.setFromCamera(mouse, camera);
    const intersects = raycaster.intersectObjects(holes);

    if(intersects.length > 0) {
        const id = intersects[0].object.userData.id;
        playTone(id);
    }
});

// 键盘交互
window.addEventListener('keydown', (e) => {
    const key = parseInt(e.key);
    if (key >= 1 && key <= 6) {
        playTone(key - 1);
    }
});

// 自动演奏模式
let autoPlayInterval;
document.getElementById('btn-auto').addEventListener('click', () => {
    if(audioCtx.state === 'suspended') audioCtx.resume();
    
    const btn = document.getElementById('btn-auto');
    if (autoPlayInterval) {
        clearInterval(autoPlayInterval);
        autoPlayInterval = null;
        btn.innerText = "启动自动演示 / AUTO PLAY";
        btn.style.background = "transparent";
        btn.style.color = "#00ffcc";
    } else {
        btn.innerText = "停止演示 / STOP";
        btn.style.background = "#00ffcc";
        btn.style.color = "black";
        
        // 随机演奏
        autoPlayInterval = setInterval(() => {
            const randomNote = Math.floor(Math.random() * 6);
            playTone(randomNote);
        }, 400);
    }
});

// 生成底部可视化条
const visualizerContainer = document.getElementById('visualizer');
const bars = [];
for(let i=0; i<20; i++) {
    const bar = document.createElement('div');
    bar.className = 'bar';
    visualizerContainer.appendChild(bar);
    bars.push(bar);
}

function updateVisualizerUI() {
    bars.forEach(bar => {
        const height = Math.random() * 50 + 5;
        bar.style.height = height + 'px';
        setTimeout(() => bar.style.height = '5px', 200);
    });
}

// --- 7. 渲染循环 ---
const clock = new THREE.Clock();
document.getElementById('loading').style.opacity = 0; // 隐藏加载文字

function animate() {
    requestAnimationFrame(animate);
    const dt = clock.getDelta();
    const time = clock.getElapsedTime();

    // 笛子待机动画
    fluteGroup.rotation.x = Math.sin(time * 0.5) * 0.1;
    fluteGroup.rotation.y += 0.005;
    
    // 笛膜高频震动
    dimu.scale.setScalar(1 + Math.sin(time * 50) * 0.1);

    // 漂浮粒子动画
    floatingParticles.rotation.y = time * 0.1;
    floatingParticles.children.forEach((mesh, i) => {
        mesh.position.y += Math.sin(time + i) * 0.02;
    });

    // 冲击波动画管理
    for (let i = shockwaves.length - 1; i >= 0; i--) {
        const sw = shockwaves[i];
        sw.scale += 5 * dt; // 扩散速度
        sw.opacity -= 2 * dt; // 消失速度
        
        sw.mesh.scale.setScalar(sw.scale);
        sw.mesh.material.opacity = sw.opacity;

        if (sw.opacity <= 0) {
            scene.remove(sw.mesh);
            shockwaves.splice(i, 1);
        }
    }

    // 孔位视觉复位
    holeVisuals.forEach(h => {
        h.scale.lerp(new THREE.Vector3(1, 1, 1), 0.1);
    });

    composer.render();
}

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    composer.setSize(window.innerWidth, window.innerHeight);
    bloomPass.setSize(new THREE.Vector2(window.innerWidth, window.innerHeight));
});

animate();