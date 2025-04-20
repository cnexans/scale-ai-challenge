export type Dataset = {
    frame_id: number
    points: DataPoint[]
    cuboids: Cuboid[]
}

export type Cuboid = {
    // Unique identifier for the cuboid
    uuid: string
    // Label or class of the cuboid
    label: string
    // Yaw (rotation around the vertical axis) in radians or degrees
    yaw: number
    // Whether the cuboid is stationary
    stationary: boolean
    // ID of the camera used for this cuboid
    camera_used: number
    // X position of the cuboid
    "position.x": number
    // Y position of the cuboid
    "position.y": number
    // Z position of the cuboid
    "position.z": number
    // Width (x dimension) of the cuboid
    "dimensions.x": number
    // Height (y dimension) of the cuboid
    "dimensions.y": number
    // Depth (z dimension) of the cuboid
    "dimensions.z": number
    // Sibling cuboid ID (if any)
    "cuboids.sibling_id": string
    // Sensor ID associated with the cuboid
    "cuboids.sensor_id": number
}

export type DataPoint = [number, number, number]