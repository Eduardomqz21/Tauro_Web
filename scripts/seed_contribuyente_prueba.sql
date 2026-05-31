USE [Ingresos];
GO

BEGIN TRY
    BEGIN TRAN;

    DECLARE @IdContribuyente BIGINT = 990001;
    DECLARE @NumeroLicencia VARCHAR(50) = 'T-990001';
    DECLARE @Ahora DATETIME = GETDATE();

    DISABLE TRIGGER ALL ON dbo.PadronContribuyentes;
    DISABLE TRIGGER ALL ON dbo.Licencias;
    DISABLE TRIGGER ALL ON dbo.Adeudos;

    IF EXISTS (SELECT 1 FROM dbo.Adeudos WHERE CuentaDepto = @NumeroLicencia)
        DELETE FROM dbo.Adeudos WHERE CuentaDepto = @NumeroLicencia;

    IF EXISTS (SELECT 1 FROM dbo.Licencias WHERE NumeroLicencia = @NumeroLicencia)
        DELETE FROM dbo.Licencias WHERE NumeroLicencia = @NumeroLicencia;

    IF EXISTS (SELECT 1 FROM dbo.PadronContribuyentes WHERE IdContribuyente = @IdContribuyente)
        DELETE FROM dbo.PadronContribuyentes WHERE IdContribuyente = @IdContribuyente;

    INSERT INTO dbo.PadronContribuyentes (
        IdContribuyente, Nombre, ApellidoPaterno, ApellidoMaterno, Sexo, PersonaMoral, RFC,
        Domicilio, Exterior, Interior, Colonia, Cruce1, Cruce2, Ciudad, CP, Municipio, Estado, Pais,
        TelefonoCasa, TelefonoTrabajo, Email, FechaAlta, ClaveUsuario, IdSistema, FechaModificacion, RegimenFiscal
    ) VALUES (
        @IdContribuyente, 'Contribuyente', 'Prueba', 'Tauro', 'M', 0, 'PRU990101AA1',
        'Calle Falsa', '123', '1', 'Centro', 'Norte', 'Sur', 'Ciudad Prueba', '00000', 'Municipio Prueba', 'Estado Prueba', 'Mexico',
        '5550000001', '5550000002', 'prueba@tauro.local', @Ahora, 'WEB', 1, @Ahora, '603'
    );

    INSERT INTO dbo.Licencias (
        NumeroLicencia, IdContribuyente, FechaAlta, FechaSolicitud, FolioLicencia, FolioAnterior, NombreNegocio,
        Linderos, Observaciones, IdColonia, IdCalle, Exterior, Interior, IdCruce1, IdCruce2, IdZona, IdPoblacion,
        Superficie, EmpleosCreados, FechaImpresion, FechaTramite, ClaveUsuario
    ) VALUES (
        @NumeroLicencia, @IdContribuyente, @Ahora, @Ahora, 990001, NULL, 'NEGOCIO PRUEBA TAURO',
        'TEST DE CONSUMO', 'Registro de prueba con adeudos', 1, 1, '123', '1', NULL, NULL, 1, 1,
        0, NULL, @Ahora, @Ahora, 'WEB'
    );

    INSERT INTO dbo.Adeudos (
        Departamento, Concepto, CuentaDepto, Referencia, FechaMovto, NumeroLicencia, FechaVence,
        Descripcion, Importe, Estado, Cargo, Ejecutor, Folio, Requerimiento, Referencia2, Referencia3
    ) VALUES
        ('02', 'AGUA',    @NumeroLicencia, 'A1', @Ahora, @NumeroLicencia, DATEADD(DAY, 10,  @Ahora), 'Agua',    120.00, 'A', 1, 'WEB', 'F01', NULL, NULL, NULL),
        ('02', 'PREDIAL', @NumeroLicencia, 'P2', @Ahora, @NumeroLicencia, DATEADD(DAY, 20,  @Ahora), 'Predial', 850.50, 'A', 1, 'WEB', 'F02', NULL, NULL, NULL),
        ('02', 'LIC',     @NumeroLicencia, 'L3', @Ahora, @NumeroLicencia, DATEADD(DAY, 30,  @Ahora), 'Licencia', 430.00, 'A', 1, 'WEB', 'F03', NULL, NULL, NULL),
        ('02', 'MULTA',   @NumeroLicencia, 'M4', @Ahora, @NumeroLicencia, DATEADD(DAY, 40,  @Ahora), 'Multa',   260.75, 'A', 1, 'WEB', 'F04', NULL, NULL, NULL),
        ('02', 'REC',     @NumeroLicencia, 'R5', @Ahora, @NumeroLicencia, DATEADD(DAY, 50,  @Ahora), 'Recolecta',190.00, 'A', 1, 'WEB', 'F05', NULL, NULL, NULL),
        ('02', 'ANUN',    @NumeroLicencia, 'A6', @Ahora, @NumeroLicencia, DATEADD(DAY, 60,  @Ahora), 'Anuncio', 725.00, 'A', 1, 'WEB', 'F06', NULL, NULL, NULL),
        ('02', 'SAN',     @NumeroLicencia, 'S7', @Ahora, @NumeroLicencia, DATEADD(DAY, 70,  @Ahora), 'Sanidad', 315.20, 'A', 1, 'WEB', 'F07', NULL, NULL, NULL),
        ('02', 'SUELO',   @NumeroLicencia, 'U8', @Ahora, @NumeroLicencia, DATEADD(DAY, 80,  @Ahora), 'Suelo',   980.00, 'A', 1, 'WEB', 'F08', NULL, NULL, NULL),
        ('02', 'OTRO',    @NumeroLicencia, 'O9', @Ahora, @NumeroLicencia, DATEADD(DAY, 90,  @Ahora), 'Otros',   150.00, 'A', 1, 'WEB', 'F09', NULL, NULL, NULL),
        ('02', 'REN',     @NumeroLicencia, 'R10', @Ahora, @NumeroLicencia, DATEADD(DAY,100,  @Ahora), 'Renov',   640.40, 'A', 1, 'WEB', 'F10', NULL, NULL, NULL);

    ENABLE TRIGGER ALL ON dbo.Adeudos;
    ENABLE TRIGGER ALL ON dbo.Licencias;
    ENABLE TRIGGER ALL ON dbo.PadronContribuyentes;

    COMMIT;

    SELECT 'OK' AS Resultado, @IdContribuyente AS IdContribuyente, @NumeroLicencia AS NumeroLicencia;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK;

    BEGIN TRY
        ENABLE TRIGGER ALL ON dbo.Adeudos;
        ENABLE TRIGGER ALL ON dbo.Licencias;
        ENABLE TRIGGER ALL ON dbo.PadronContribuyentes;
    END TRY
    BEGIN CATCH
    END CATCH;

    THROW;
END CATCH;
GO