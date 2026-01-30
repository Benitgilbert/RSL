const tf = require('@tensorflow/tfjs');
const fs = require('fs');
const csv = require('csv-parser');

const DATA_FILE = 'dataset.csv';
const MODEL_DIR = 'model_output';

async function loadData() {
    const dataset = [];
    const labels = new Set();

    return new Promise((resolve, reject) => {
        fs.createReadStream(DATA_FILE)
            .pipe(csv())
            .on('data', (row) => {
                const label = row.label;
                labels.add(label);

                // Convert v0..v62 to array
                const features = [];
                for (let i = 0; i < 63; i++) {
                    if (row[`v${i}`] === undefined) {
                        // If header mapping is slightly off, specific check might be needed
                        // But generally keys should match
                        continue;
                    }
                    features.push(parseFloat(row[`v${i}`]));
                }

                dataset.push({ label, features });
            })
            .on('end', () => {
                resolve({ dataset, labels: Array.from(labels) });
            })
            .on('error', reject);
    });
}

async function run() {
    console.log('Loading data...');
    const { dataset, labels } = await loadData();

    if (dataset.length === 0) {
        console.error('No data found!');
        return;
    }

    console.log(`Loaded ${dataset.length} samples.`);
    console.log('Labels:', labels);

    // Encode labels
    const labelMap = {};
    labels.forEach((l, i) => labelMap[l] = i);

    // Balance the dataset (Downsampling)
    const grouped = {};
    dataset.forEach(d => {
        if (!grouped[d.label]) grouped[d.label] = [];
        grouped[d.label].push(d);
    });

    const balancedDataset = [];
    Object.keys(grouped).forEach(label => {
        const samples = grouped[label];
        if (samples.length > 80) { // Cap at 80 to match others roughly
            // Shuffle and take 80
            tf.util.shuffle(samples);
            balancedDataset.push(...samples.slice(0, 80));
            console.log(`Downsampled ${label}: ${samples.length} -> 80`);
        } else {
            balancedDataset.push(...samples);
            console.log(`Kept ${label}: ${samples.length}`);
        }
    });

    // Use balanced dataset
    tf.util.shuffle(balancedDataset);
    console.log(`Balanced Total: ${balancedDataset.length} samples.`);

    // Convert to Tensors
    const X_data = balancedDataset.map(d => d.features);
    const y_data = balancedDataset.map(d => labelMap[d.label]);

    const xs = tf.tensor2d(X_data);
    const ys = tf.oneHot(tf.tensor1d(y_data, 'int32'), labels.length);

    // Build Model
    const model = tf.sequential();
    model.add(tf.layers.dense({
        inputShape: [63],
        units: 64,
        activation: 'relu'
    }));
    model.add(tf.layers.dropout({ rate: 0.2 }));
    model.add(tf.layers.dense({
        units: 32,
        activation: 'relu'
    }));
    model.add(tf.layers.dense({
        units: labels.length,
        activation: 'softmax'
    }));

    model.compile({
        optimizer: 'adam',
        loss: 'categoricalCrossentropy',
        metrics: ['accuracy']
    });

    console.log('Training model...');
    await model.fit(xs, ys, {
        epochs: 50,
        batchSize: 16,
        validationSplit: 0.2,
        callbacks: {
            onEpochEnd: (epoch, logs) => {
                if ((epoch + 1) % 10 === 0) {
                    console.log(`Epoch ${epoch + 1}: loss = ${logs.loss.toFixed(4)}, acc = ${logs.acc.toFixed(4)}`);
                }
            }
        }
    });

    console.log('Saving model...');
    if (!fs.existsSync(MODEL_DIR)) {
        fs.mkdirSync(MODEL_DIR);
    }

    // Custom Save Handler to avoid tfjs-node dependency
    const saveHandler = tf.io.withSaveHandler(async (artifacts) => {
        // 1. Save Weights
        // artifacts.weightData is an ArrayBuffer. Convert to Buffer.
        const weightData = Buffer.from(artifacts.weightData);
        const weightFileName = 'weights.bin';
        fs.writeFileSync(`${MODEL_DIR}/${weightFileName}`, weightData);

        // 2. Prepare Model JSON
        const modelTopology = artifacts.modelTopology;
        const weightsManifest = [{
            paths: [`./${weightFileName}`],
            weights: artifacts.weightSpecs
        }];

        const modelJSON = {
            modelTopology: modelTopology,
            format: artifacts.format,
            generatedBy: artifacts.generatedBy,
            convertedBy: artifacts.convertedBy,
            weightsManifest: weightsManifest
        };

        // 3. Save JSON
        fs.writeFileSync(`${MODEL_DIR}/model.json`, JSON.stringify(modelJSON, null, 2));

        return {
            modelArtifactsInfo: {
                dateSaved: new Date(),
                modelTopologyType: 'JSON',
                weightDataBytes: weightData.byteLength,
            }
        };
    });

    await model.save(saveHandler);

    // Save label map for frontend
    fs.writeFileSync(`${MODEL_DIR}/labels.json`, JSON.stringify(labels));

    console.log('Done! Model saved to', MODEL_DIR);
}

run();
