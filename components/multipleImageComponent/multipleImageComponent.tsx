import React, { useState, useRef, useEffect, Fragment } from 'react';
import * as faceapi from 'face-api.js';
import styles from './multipleImageComponent.module.scss';

function MultipleImageComponent() {
    const [modelsLoaded, setModelsLoaded] = useState(false);
    const [photos, setPhotos] = useState<string[]>([]);
    const [faceAreas, setFaceAreas] = useState<number[]>([]);
    const [messages, setMessages] = useState<string[]>([]);
    const [processingTimes, setProcessingTimes] = useState<number[]>([]);
    const [loadingTime, setLoadingTime] = useState<number>(0);
    const inputRef = useRef<HTMLInputElement>(null);
    useEffect(() => {
        const loadModels = async () => {
            const start = new Date();
            const MODEL_URL = '/models';
            await Promise.all([
                faceapi.nets.ssdMobilenetv1.loadFromUri(MODEL_URL),
            ]);
            const end = new Date();
            const loadingTime = (end.getTime() - start.getTime()) / 1000;
            console.log(`Loading time: ${loadingTime} seconds`);
            setLoadingTime(loadingTime);
            setModelsLoaded(true);
        };
        loadModels();
    }, []);

    const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement> | FileList) => {
        const files = 'length' in e ? e : e.target.files;
        if (!files) return;
        const newPhotos: string[] = [];

        for (let i = 0; i < files.length; i++) {
            const file = files[i];
            const imageUrl = URL.createObjectURL(file);
            newPhotos.push(imageUrl);
        }

        setPhotos(prevPhotos => [...prevPhotos, ...newPhotos]);
    };

    const removePhoto = (index: number) => {
        setPhotos(prevPhotos => prevPhotos.filter((_, i) => i !== index));
        setFaceAreas(prevFaceAreas => prevFaceAreas.filter((_, i) => i !== index));
        setMessages(prevMessages => prevMessages.filter((_, i) => i !== index));
    };

    const handleImageLoad = async (e: React.SyntheticEvent<HTMLImageElement, Event>) => {
        const img = e.target as HTMLImageElement;
        const startTime = performance.now();
        const imageUrl = img.src;
        const index = photos.indexOf(imageUrl);
        if (modelsLoaded && img.complete) {
            const detections = await faceapi.detectAllFaces(img, new faceapi.SsdMobilenetv1Options())

            const endTime = performance.now();
            const processingTime = (endTime - startTime) / 1000;
            setProcessingTimes(prevProcessingTimes => {
                const newProcessingTimes = [...prevProcessingTimes];
                newProcessingTimes[index] = processingTime;
                return newProcessingTimes;
            });

            const ruleMessages = [];
            const faceCount = detections.length;
            if (faceCount === 0) {
                ruleMessages.push('沒有偵測到人臉');
                setMessages(prevMessages => {
                    const newMessages = [...prevMessages];
                    newMessages[index] = ruleMessages.join('，');
                    return newMessages;
                });
                return;
            }
            if (faceCount > 1) {
                ruleMessages.push('偵測到多個人臉');
                setMessages(prevMessages => {
                    const newMessages = [...prevMessages];
                    newMessages[index] = ruleMessages.join('，');
                    return newMessages;
                });
                return;
            }

            const faceArea = faceCount > 0 ? (detections[0].box.area / (detections[0].imageHeight * detections[0].imageWidth)) * 100 : 0;

            if (detections[0].imageWidth < 640) {
                ruleMessages.push('寬度至少要有640px');
            }
            if (detections[0].imageHeight < 480) {
                ruleMessages.push('高度至少要有480px');
            }
            if (faceArea < 10) {
                ruleMessages.push('face area至少要有10%');
            }

            setFaceAreas(prevFaceAreas => {
                const newFaceAreas = [...prevFaceAreas];
                newFaceAreas[index] = faceArea;
                return newFaceAreas;
            });
            setMessages(prevMessages => {
                const newMessages = [...prevMessages];
                newMessages[index] = ruleMessages.join('，');
                return newMessages;
            });
        }
    }

    const handleDrop = (e) => {
        e.preventDefault();
        const files = e.dataTransfer.files;
        if (files && files.length > 0) {
            inputRef.current.files = files;
            handleImageUpload(files);
        }
    };

    const handleDragOver = (e) => {
        e.preventDefault();
    };

    return (
        <div>
            <input
                className={styles.inputFile}
                ref={inputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleImageUpload}
                title='image'
            />
            <div className={styles.inputFileArea}
                onClick={() => inputRef.current?.click()}
                onDrop={handleDrop}
                onDragOver={handleDragOver}>
                <div className={styles.inputFileText}>Upload</div>
            </div>
            {loadingTime > 0 && <div>Models loaded in {loadingTime} seconds</div>}
            <div className={styles.sampleImageContainer}>
                {[...Array(5)].map((_, index) => (
                    <div key={index} className={styles.sampleImage}>
                        <img src={`/images/sample${index + 1}.jpg`}
                            alt={`sample${index + 1}`} className={styles.sampleImage}
                        />
                    </div>
                ))}
            </div>

            <div className={styles.container}>
                {photos.map((photo, index) => (
                    <div key={index} className={styles.photoCanvasContainer}>
                        <div className={styles.photoContainer}>
                            <img src={photo} alt='photo' className={styles.photo} onLoad={handleImageLoad} />
                            <div className={styles.message}>{messages[index]}</div>
                            <button className={styles.removeButton} onClick={() => removePhoto(index)}>X</button>
                        </div>
                        <div>Area: {faceAreas[index]}%</div>
                        <div>Processing Time: {processingTimes[index]}s</div>
                    </div>
                ))}

            </div>
        </div>
    );
}

export default MultipleImageComponent;
