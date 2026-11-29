import { Alert, Button } from "react-bootstrap";

export default function EstadoDatos({ cargando, error, recargar }) {
    if (cargando) return <p role="status">Cargando datos…</p>;
    if (!error) return null;
    return <Alert variant="danger" role="alert">
        <p>{error}</p>
        <Button variant="outline-danger" onClick={recargar}>Reintentar</Button>
    </Alert>;
}
