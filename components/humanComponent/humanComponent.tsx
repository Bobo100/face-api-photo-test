import { useState, useRef } from 'react';
import styles from './humanComponent.module.scss'
import imageCropUtils from '../utils/imageCropUtils';
import useDetectFace from '../hooks/use-detect-face';

const leftEyeArray = ['leftEyeUpper0', 'leftEyeLower0'];
const rightEyeArray = ['rightEyeUpper0', 'rightEyeLower0'];

const lipsArray = [
    'lipsUpperOuter',
    'lipsUpperInner',
    'lipsUpperSemiInner',
    'lipsUpperSemiOuter',
    'lipsLowerOuter',
    'lipsLowerInner',
    'lipsLowerSemiInner',
    'lipsLowerSemiOuter',
];

const temp = [374.0, 401.0, 820.0, 1046.0]
const tempEyePoints = {
    left: [{
        x: 507,
        y: 645
    }],
    right: [{
        x: 726,
        y: 644
    }]
}

const LIMIT_FACE_AREA = 128 * 128;
const LIMIT_FACE_WIDTH = 200;

const boundingBox = (points) => {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    for (let [x, y] of points) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
    }

    return { minX, minY, maxX, maxY };
};

const getAnnotationPoints = (faceData: any, annotationName: string) => {
    if (!faceData || !annotationName) return;
    const points = faceData.annotations[annotationName].map((point: any) => {
        return { x: point[0], y: point[1] };
    });
    return points;
}

const findLeftRightPoints = (points: any) => {
    let leftPoint = { x: points[0].x, y: points[0].y };
    let rightPoint = { x: points[0].x, y: points[0].y };

    points.forEach((point) => {
        if (point.x < leftPoint.x) {
            leftPoint.x = point.x;
            leftPoint.y = point.y;
        }
        if (point.x > rightPoint.x) {
            rightPoint.x = point.x;
            rightPoint.y = point.y;
        }
    });

    return { leftPoint, rightPoint };
}

const findEyeCenter = (eyePoints: any) => {
    let centerX = 0;
    let centerY = 0;

    eyePoints.forEach((point: any) => {
        centerX += point.x;
        centerY += point.y;
    });

    centerX /= eyePoints.length;
    centerY /= eyePoints.length;

    return { x: centerX, y: centerY };
}

const HumanComponent = () => {
    const [pitch, setPitch] = useState(0);
    const [yaw, setYaw] = useState(0);
    const [roll, setRoll] = useState(0);
    const imageContainerRef = useRef(null);
    const imagesRef = useRef(null);
    const canvasRef = useRef(null);

    const { human, modelsLoaded } = useDetectFace()

    async function detectFaces() {
        if (!imagesRef.current || !canvasRef.current || !modelsLoaded) return;
        const ctx = canvasRef.current.getContext('2d');
        ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);

        const detect = await human.detect(imagesRef.current);
        if (detect) {
            canvasRef.current.width = detect.width;
            canvasRef.current.height = detect.height;
            human.draw.all(canvasRef.current, detect)

            if (detect.face && detect.face.length === 1) {
                const face = detect.face[0];
                setPitch(radianToDegree(face.rotation.angle.pitch));
                setYaw(radianToDegree(face.rotation.angle.yaw));
                setRoll(radianToDegree(face.rotation.angle.roll));

                const box = face.box;
                const size = face.size;
                const x = box[0];
                const y = box[1];
                const width = box[2];
                const height = box[3];

                const drawArray = [
                    'lipsUpperOuter', 'lipsUpperInner', 'lipsUpperSemiInner', 'lipsUpperSemiOuter',
                    'lipsLowerOuter', 'lipsLowerInner', 'lipsLowerSemiInner', 'lipsLowerSemiOuter',
                    'noseTip', 'noseBottom', 'noseLeftCorner', 'noseRightCorner',
                ];
                const colorArray = ['red', 'green', 'blue', 'yellow', 'purple', 'orange', 'pink', 'brown', 'black', 'white', 'gray', 'cyan', 'magenta', 'lime', 'teal', 'indigo', 'maroon', 'navy', 'olive', 'silver'];

                const lipsArray = [
                    'lipsUpperOuter', 'lipsUpperInner', 'lipsUpperSemiInner', 'lipsUpperSemiOuter',
                    'lipsLowerOuter', 'lipsLowerInner', 'lipsLowerSemiInner', 'lipsLowerSemiOuter',
                ];
                const lipsPoints = lipsArray.map((key) => {
                    return getAnnotationPoints(face, key);
                });
                const lipsPointsFlat = lipsPoints.flat();

                const { leftPoint: leftLipsPoint, rightPoint: rightLipsPoint } = findLeftRightPoints(lipsPointsFlat);
                ctx.beginPath();
                ctx.arc(leftLipsPoint.x, leftLipsPoint.y, 2, 0, 2 * Math.PI);
                ctx.arc(rightLipsPoint.x, rightLipsPoint.y, 2, 0, 2 * Math.PI);
                ctx.fillStyle = 'red';
                ctx.fill();

                const leftEyePoints = leftEyeArray
                    .map((key) => {
                        return imageCropUtils.getAnnotationPoints(face, key);
                    })
                    .flat();

                const rightEyePoints = rightEyeArray
                    .map((key) => {
                        return imageCropUtils.getAnnotationPoints(face, key);
                    })
                    .flat();

                const eyePoints = tempEyePoints;

                eyePoints.left.forEach((point) => {
                    ctx.beginPath();
                    ctx.arc(point.x, point.y, 2, 0, 2 * Math.PI);
                    ctx.fillStyle = 'red';
                    ctx.fill();
                });
                eyePoints.right.forEach((point) => {
                    ctx.beginPath();
                    ctx.arc(point.x, point.y, 2, 0, 2 * Math.PI);
                    ctx.fillStyle = 'red';
                    ctx.fill();
                });



                const faceMesh = face.mesh.map((item) => {
                    return [item[0], item[1]];
                });
                const { minX, minY, maxX, maxY } = boundingBox(faceMesh);

                ctx.beginPath();
                ctx.lineWidth = 3;
                ctx.strokeStyle = 'white';
                ctx.moveTo(minX, minY);
                ctx.lineTo(maxX, minY);
                ctx.lineTo(maxX, maxY);
                ctx.lineTo(minX, maxY);
                ctx.lineTo(minX, minY);
                ctx.stroke();
                ctx.font = '30px Arial';
                ctx.fillStyle = 'white';
                ctx.fillText('BoundingBox', minX, minY);


                const {
                    scale,
                    cropRect,
                    smartCropBbox,
                    smartCropBboxError,
                    cropBlob,
                    originalImage,
                    avgEyePoints,
                    eyeCenter
                } = imageCropUtils.cropFaceForMakeup(imagesRef.current, eyePoints,
                    temp
                );
                console.log('scale', scale, 'cropRect', cropRect, 'smartCropBbox', smartCropBbox, 'smartCropBboxError', smartCropBboxError, 'originalImage', originalImage, 'avgEyePoints', avgEyePoints)

                const { cropLeft, cropTop, cropRight, cropBottom } = smartCropBbox;
                ctx.beginPath();
                ctx.lineWidth = 3;
                ctx.strokeStyle = 'red';
                ctx.moveTo(cropLeft, cropTop);
                ctx.lineTo(cropRight, cropTop);
                ctx.lineTo(cropRight, cropBottom);
                ctx.lineTo(cropLeft, cropBottom);
                ctx.lineTo(cropLeft, cropTop);
                ctx.stroke();
                ctx.font = '30px Arial';
                ctx.fillStyle = 'red';
                ctx.fillText('smartCropBbox', cropLeft, cropTop);


                const { cropLeft: cropLeftRect, cropTop: cropTopRect, cropRight: cropRightRect, cropBottom: cropBottomRect } = cropRect;
                ctx.beginPath();
                ctx.lineWidth = 3;
                ctx.strokeStyle = 'blue';
                ctx.moveTo(cropLeftRect, cropTopRect);
                ctx.lineTo(cropRightRect, cropTopRect);
                ctx.lineTo(cropRightRect, cropBottomRect);
                ctx.lineTo(cropLeftRect, cropBottomRect);
                ctx.lineTo(cropLeftRect, cropTopRect);
                ctx.stroke();
                console.log('x, y, width, height', x, y, width, height)
                ctx.font = '30px Arial';
                ctx.fillStyle = 'blue';
                ctx.fillText('我們原本裁減的', cropLeftRect, cropTopRect);

                ctx.beginPath();
                ctx.lineWidth = 3;
                ctx.strokeStyle = 'red';
                ctx.arc(eyeCenter.x, eyeCenter.y, 2, 0, 2 * Math.PI);
                ctx.fillStyle = 'red';
                ctx.fill();

                ctx.beginPath();
                ctx.lineWidth = 3;
                ctx.strokeStyle = 'red';
                ctx.arc(avgEyePoints.left.x, avgEyePoints.left.y, 2, 0, 2 * Math.PI);
                ctx.fillStyle = 'red';
                ctx.fill();

                ctx.beginPath();
                ctx.lineWidth = 3;
                ctx.strokeStyle = 'red';
                ctx.arc(avgEyePoints.right.x, avgEyePoints.right.y, 2, 0, 2 * Math.PI);
                ctx.fillStyle = 'red';
                ctx.fill();

            }
        } else {
            console.log('no detect')
        }
    }

    const radianToDegree = (radian: number) => {
        return radian * 180 / Math.PI;
    }

    const isOverPitch = (degree: number) => {
        return Math.abs(degree) > 10;
    }

    const isOverYaw = (degree: number) => {
        return Math.abs(degree) > 15;
    }

    if (!modelsLoaded) {
        return <div>Loading...</div>;
    }

    return (
        <div className={styles.container}>
            <div>
                <input type="file" accept="image/*" onChange={(e) => {
                    const file = e.target.files[0];
                    const reader = new FileReader();
                    reader.onload = (event) => {
                        imagesRef.current.src = event.target.result;
                    };
                    if (file)
                        reader.readAsDataURL(file);
                }} />
                <div className={isOverPitch(pitch) ? styles.red : ''}>
                    {`Pitch: ${pitch}`}
                </div>
                <div className={isOverYaw(yaw) ? styles.red : ''}>
                    {`Yaw: ${yaw}`}
                </div>
                <div>
                    {`Roll: ${roll}`}
                </div>
                <div onClick={() => {
                    const a = document.createElement('a');
                    a.href = canvasRef.current.toDataURL('image/png');
                    a.download = 'face.png';
                    a.click();
                }}>Download</div>
            </div>
            <div className={styles.imageContainer}
                ref={imageContainerRef}
            >
                <img
                    ref={imagesRef}
                    alt="test"
                    onLoad={() => detectFaces()}
                />
                <canvas
                    className={styles.canvas}
                    ref={canvasRef} />
            </div>
        </div >
    );
};

export default HumanComponent;
